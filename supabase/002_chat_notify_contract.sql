-- 일벌 2차: 채팅 · 알림 · 전자 근로계약서 · 정산 기록
-- schema.sql 을 이미 실행한 프로젝트에서 이 파일 전체를 SQL Editor 에 붙여넣고 Run 하세요.
-- 여러 번 실행해도 됩니다.

-- 공고: 휴게시간, 임금 지급 방법 (근로계약서에 들어감)
alter table public.jobs add column if not exists break_text text not null default '';
alter table public.jobs add column if not exists pay_method text not null default '근무 당일 계좌이체';

-- 지원: 계약서 · 서명 · 지급 기록
alter table public.applications add column if not exists contract jsonb;
alter table public.applications add column if not exists employer_signed_at timestamptz;
alter table public.applications add column if not exists worker_signed_at timestamptz;
alter table public.applications add column if not exists paid_amount integer;
alter table public.applications add column if not exists paid_at timestamptz;

-- 목록용 보기에 새 칸 추가
drop view if exists public.jobs_with_counts;
create view public.jobs_with_counts with (security_invoker = false) as
select j.id, j.owner_id, j.title, j.company, j.category, j.pay, j.pay_type, j.work_date, j.time_text,
  j.address, j.lat, j.lng, j.need, j.tags, j.urgent, j.description, j.closed, j.created_at,
  j.break_text, j.pay_method,
  (select count(*) from public.applications a where a.job_id = j.id and a.status in ('applied','confirmed','done'))::int as applied_count
from public.jobs j;
grant select on public.jobs_with_counts to anon, authenticated;

-- 알림
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text not null default '/',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "noti read" on public.notifications;
create policy "noti read" on public.notifications for select using (auth.uid() = user_id);
drop policy if exists "noti update" on public.notifications;
create policy "noti update" on public.notifications for update using (auth.uid() = user_id);
drop policy if exists "noti delete" on public.notifications;
create policy "noti delete" on public.notifications for delete using (auth.uid() = user_id);

-- 채팅 (지원 한 건마다 구인자와 지원자 둘만의 대화방)
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  application_id bigint not null references public.applications(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists messages_app_idx on public.messages (application_id, created_at);
alter table public.messages enable row level security;

create or replace function public.is_party(p_app bigint) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.applications a join public.jobs j on j.id = a.job_id
                 where a.id = p_app and (a.user_id = auth.uid() or j.owner_id = auth.uid()))
$$;
grant execute on function public.is_party(bigint) to authenticated;

drop policy if exists "msg read" on public.messages;
create policy "msg read" on public.messages for select using (public.is_party(application_id));
drop policy if exists "msg insert" on public.messages;
create policy "msg insert" on public.messages for insert with check (sender_id = auth.uid() and public.is_party(application_id));

-- 지원 변경 규칙 (기존 규칙을 대체)
--  지원자: 취소 · 재지원, 본인 서명(한 번)
--  구인자: 확정 · 거절 · 근무완료, 본인 서명(한 번), 지급 기록
--  채용확정 순간에 계약서 내용을 고정해 둠
create or replace function public.check_app_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare j public.jobs; p public.profiles; me uuid := auth.uid();
begin
  select * into j from public.jobs where id = new.job_id;
  if new.job_id <> old.job_id or new.user_id <> old.user_id then
    raise exception '공고와 지원자는 바꿀 수 없습니다';
  end if;
  if me is null then return new; end if; -- 관리 작업
  if new.contract is distinct from old.contract and not (new.status = 'confirmed' and old.status <> 'confirmed') then
    new.contract := old.contract;
  end if;
  if me = old.user_id and me <> j.owner_id then
    if new.status <> old.status and (new.status not in ('cancelled','applied') or (new.status = 'applied' and old.status <> 'cancelled')) then
      raise exception '지원자는 취소 또는 재지원만 할 수 있습니다';
    end if;
    if new.employer_signed_at is distinct from old.employer_signed_at
       or new.paid_amount is distinct from old.paid_amount or new.paid_at is distinct from old.paid_at then
      raise exception '구인자만 바꿀 수 있는 항목입니다';
    end if;
    if new.worker_signed_at is distinct from old.worker_signed_at then
      if old.worker_signed_at is not null or old.contract is null then raise exception '서명할 계약서가 없거나 이미 서명했습니다'; end if;
      new.worker_signed_at := now();
    end if;
  elsif me = j.owner_id then
    if new.status <> old.status and new.status not in ('confirmed','rejected','done') then
      raise exception '구인자는 확정·거절·근무완료만 할 수 있습니다';
    end if;
    new.message := old.message;
    if new.worker_signed_at is distinct from old.worker_signed_at then raise exception '지원자만 서명할 수 있습니다'; end if;
    if new.employer_signed_at is distinct from old.employer_signed_at then
      if old.employer_signed_at is not null or coalesce(new.contract, old.contract) is null then raise exception '서명할 계약서가 없거나 이미 서명했습니다'; end if;
      new.employer_signed_at := now();
    end if;
    if new.paid_amount is distinct from old.paid_amount then new.paid_at := case when new.paid_amount is null then null else now() end; end if;
  else
    raise exception '권한이 없습니다';
  end if;
  -- 채용확정 시 계약서 고정
  if new.status = 'confirmed' and old.status <> 'confirmed' and old.contract is null then
    select * into p from public.profiles where id = new.user_id;
    new.contract := jsonb_build_object(
      'company', j.company, 'worker_name', coalesce(p.name, ''), 'worker_phone', coalesce(p.phone, ''),
      'work_date', j.work_date, 'time_text', j.time_text, 'break_text', j.break_text,
      'address', j.address, 'duty', j.title, 'description', j.description,
      'pay', j.pay, 'pay_type', j.pay_type, 'pay_method', j.pay_method,
      'made_at', now());
  end if;
  return new;
end $$;

-- 알림 만들기
create or replace function public.notify(p_user uuid, p_title text, p_body text, p_link text) returns void
language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body, link) values (p_user, p_title, p_body, p_link)
$$;
revoke execute on function public.notify(uuid, text, text, text) from public, anon, authenticated;

create or replace function public.on_app_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare j public.jobs;
begin
  select * into j from public.jobs where id = new.job_id;
  if tg_op = 'INSERT' or (new.status = 'applied' and old.status = 'cancelled') then
    perform public.notify(j.owner_id, '새 지원자', j.title, '/mypage');
  elsif new.status <> old.status then
    if new.status = 'confirmed' then perform public.notify(new.user_id, '채용이 확정되었습니다', j.title || ' · 근로계약서에 서명해 주세요', '/contract/' || new.id);
    elsif new.status = 'rejected' then perform public.notify(new.user_id, '이번에는 함께하지 못하게 되었습니다', j.title, '/applications');
    elsif new.status = 'done' then perform public.notify(new.user_id, '근무완료 처리되었습니다', j.title, '/mypage');
    elsif new.status = 'cancelled' then perform public.notify(j.owner_id, '지원 취소', j.title, '/mypage');
    end if;
  end if;
  if tg_op = 'UPDATE' then
    if new.paid_at is not null and old.paid_at is null then
      perform public.notify(new.user_id, '임금 지급이 기록되었습니다', j.title || ' · ' || new.paid_amount || '원', '/mypage');
    end if;
    if new.worker_signed_at is not null and old.worker_signed_at is null then
      perform public.notify(j.owner_id, '지원자가 근로계약서에 서명했습니다', j.title, '/contract/' || new.id);
    end if;
    if new.employer_signed_at is not null and old.employer_signed_at is null then
      perform public.notify(new.user_id, '구인자가 근로계약서에 서명했습니다', j.title, '/contract/' || new.id);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists app_notify on public.applications;
create trigger app_notify after insert or update on public.applications
  for each row execute function public.on_app_change();

create or replace function public.on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare a public.applications; j public.jobs; to_user uuid;
begin
  select * into a from public.applications where id = new.application_id;
  select * into j from public.jobs where id = a.job_id;
  to_user := case when new.sender_id = a.user_id then j.owner_id else a.user_id end;
  -- 같은 대화방에 읽지 않은 메시지 알림이 있으면 새로 만들지 않음
  if not exists (select 1 from public.notifications where user_id = to_user and link = '/chat/' || a.id and read_at is null) then
    perform public.notify(to_user, '새 메시지', j.title || ': ' || left(new.body, 40), '/chat/' || a.id);
  end if;
  return new;
end $$;
drop trigger if exists msg_notify on public.messages;
create trigger msg_notify after insert on public.messages
  for each row execute function public.on_message();

-- 실시간 수신 (채팅 · 알림)
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end;
  end if;
end $$;

-- 네이버 로그인 연결 (서버만 사용, 일반 사용자는 볼 수 없음)
create table if not exists public.oauth_links (
  provider text not null,
  provider_uid text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (provider, provider_uid)
);
alter table public.oauth_links enable row level security;

-- 회원가입 정보: 역할, 약관 동의 기록
alter table public.profiles add column if not exists role text not null default 'worker';
alter table public.profiles add column if not exists agreed_terms_at timestamptz;
alter table public.profiles add column if not exists agreed_privacy_at timestamptz;
alter table public.profiles add column if not exists agreed_location_at timestamptz;
alter table public.profiles add column if not exists agreed_marketing_at timestamptz;
alter table public.profiles add column if not exists onboarded_at timestamptz;
do $$ begin
  alter table public.profiles add constraint profiles_role_chk check (role in ('worker','employer','both'));
exception when duplicate_object then null; end $$;
