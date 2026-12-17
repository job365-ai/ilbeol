-- 즉석일자리 데이터베이스
-- Supabase 대시보드 > SQL Editor 에 전체를 붙여넣고 Run 하세요.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 60),
  company text not null check (char_length(company) between 1 and 40),
  category text not null,
  pay integer not null check (pay > 0),
  pay_type text not null check (pay_type in ('일급','시급')),
  work_date date not null,
  time_text text not null,
  address text not null,
  lat double precision not null,
  lng double precision not null,
  need integer not null check (need between 1 and 500),
  tags text[] not null default '{}',
  urgent boolean not null default false,
  description text not null default '',
  contact text not null default '',
  closed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists jobs_date_idx on public.jobs (work_date);

create table if not exists public.applications (
  id bigint generated always as identity primary key,
  job_id bigint not null references public.jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'applied' check (status in ('applied','confirmed','rejected','done','cancelled')),
  message text not null default '',
  created_at timestamptz not null default now(),
  unique (job_id, user_id)
);

-- 공고별 지원자 수 (공개용). 연락처(contact)는 빼고 보여 줍니다.
drop view if exists public.jobs_with_counts;
create view public.jobs_with_counts with (security_invoker = false) as
select j.id, j.owner_id, j.title, j.company, j.category, j.pay, j.pay_type, j.work_date, j.time_text,
  j.address, j.lat, j.lng, j.need, j.tags, j.urgent, j.description, j.closed, j.created_at,
  (select count(*) from public.applications a where a.job_id = j.id and a.status in ('applied','confirmed','done'))::int as applied_count
from public.jobs j;
grant select on public.jobs_with_counts to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

-- profiles: 본인 것만 읽고 쓰기, 구인자는 자기 공고 지원자 프로필 열람
drop policy if exists "profiles self" on public.profiles;
create policy "profiles self" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles of my applicants" on public.profiles;
create policy "profiles of my applicants" on public.profiles for select using (
  exists (select 1 from public.applications a join public.jobs j on j.id = a.job_id
          where a.user_id = profiles.id and j.owner_id = auth.uid())
);

-- jobs: 누구나 조회, 로그인한 사람만 등록, 본인 공고만 수정·삭제
-- 원본 표는 구인자 본인만 읽습니다(연락처 보호). 목록은 jobs_with_counts 로 봅니다.
drop policy if exists "jobs read" on public.jobs;
create policy "jobs read" on public.jobs for select using (auth.uid() = owner_id);
drop policy if exists "jobs insert" on public.jobs;
create policy "jobs insert" on public.jobs for insert with check (auth.uid() = owner_id);
drop policy if exists "jobs update" on public.jobs;
create policy "jobs update" on public.jobs for update using (auth.uid() = owner_id);
drop policy if exists "jobs delete" on public.jobs;
create policy "jobs delete" on public.jobs for delete using (auth.uid() = owner_id);

-- applications: 지원자 본인 또는 해당 공고 구인자만 조회
drop policy if exists "apps read" on public.applications;
create policy "apps read" on public.applications for select using (
  auth.uid() = user_id or exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = auth.uid())
);
drop policy if exists "apps insert" on public.applications;
create policy "apps insert" on public.applications for insert with check (auth.uid() = user_id and status = 'applied');
drop policy if exists "apps update" on public.applications;
create policy "apps update" on public.applications for update using (
  auth.uid() = user_id or exists (select 1 from public.jobs j where j.id = job_id and j.owner_id = auth.uid())
);

-- 가입 시 프로필 자동 생성
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone) values (new.id, coalesce(new.phone, '')) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 지원 상태 변경 규칙: 지원자는 취소·재지원만, 구인자는 확정·거절·근무완료만
create or replace function public.check_app_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  select owner_id into owner from public.jobs where id = new.job_id;
  if new.job_id <> old.job_id or new.user_id <> old.user_id then
    raise exception '공고와 지원자는 바꿀 수 없습니다';
  end if;
  if auth.uid() = old.user_id and auth.uid() <> owner then
    if new.status not in ('cancelled','applied') or (new.status = 'applied' and old.status <> 'cancelled') then
      raise exception '지원자는 취소 또는 재지원만 할 수 있습니다';
    end if;
  elsif auth.uid() = owner then
    if new.status not in ('confirmed','rejected','done') then
      raise exception '구인자는 확정·거절·근무완료만 할 수 있습니다';
    end if;
    new.message := old.message;
  end if;
  return new;
end $$;
drop trigger if exists app_status_guard on public.applications;
create trigger app_status_guard before update on public.applications
  for each row execute function public.check_app_status();

-- 연락처: 구인자 본인 또는 채용확정된 지원자만 받습니다
create or replace function public.job_contact(p_job bigint) returns text
language sql security definer set search_path = public stable as $$
  select j.contact from public.jobs j
  where j.id = p_job and (j.owner_id = auth.uid() or exists (
    select 1 from public.applications a where a.job_id = j.id and a.user_id = auth.uid() and a.status in ('confirmed','done')))
$$;
grant execute on function public.job_contact(bigint) to authenticated;
