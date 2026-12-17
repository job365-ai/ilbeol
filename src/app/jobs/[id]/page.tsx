"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { apply, getJob, jobContact, myApplication, setAppStatus } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase";
import type { Application, Job } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";
import { CATS, STATUS_LABEL, fmtDate, won } from "@/lib/util";

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, ready } = useAuth();
  const [job, setJob] = useState<Job | null | undefined>();
  const [app, setApp] = useState<Application | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");

  const load = async () => {
    const j = await getJob(Number(id)); setJob(j);
    if (j && user) { setApp(await myApplication(j.id, user.id)); setContact(await jobContact(j.id)); }
  };
  useEffect(() => { if (ready) load().catch((e) => setNote(e.message)); }, [id, ready, user]); // eslint-disable-line

  if (job === undefined) return <div className="empty" style={{ marginTop: 20 }}>불러오는 중…</div>;
  if (!job) return <div className="empty" style={{ marginTop: 20 }}>없는 공고입니다. <Link href="/jobs">목록으로</Link></div>;
  const full = job.applied_count >= job.need;
  const mine = user && job.owner_id === user.id;
  const active = app && app.status !== "cancelled";

  const doApply = async () => {
    if (!user) return;
    setBusy(true); setNote("");
    try { await apply(job.id, user.id, msg); await load(); setNote("지원했습니다. 구인자가 확인하면 지원내역에서 상태가 바뀝니다."); }
    catch (e) { setNote((e as Error).message); }
    setBusy(false);
  };
  const doCancel = async () => {
    if (!app) return; setBusy(true);
    try { await setAppStatus(app.id, "cancelled"); await load(); setNote("지원을 취소했습니다."); } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  };

  return (
    <div style={{ maxWidth: 680, margin: "20px auto 0" }}>
      <Link href="/jobs" className="meta">← 목록</Link>
      <div className="panel" style={{ marginTop: 10 }}>
        <div className="row">
          <span className="cat" style={{ background: CATS[job.category] ?? CATS["기타"] }}>{job.category}</span>
          {job.urgent && <span className="urgent">급구</span>}
        </div>
        <h1 style={{ fontSize: 26, margin: "10px 0 4px" }}>{job.title}</h1>
        <div className="pay">{won(job.pay)}<small>{job.pay_type}</small></div>
        <dl className="info">
          <dt>업체</dt><dd>{job.company}</dd>
          <dt>근무일</dt><dd>{fmtDate(job.work_date)}</dd>
          <dt>시간</dt><dd>{job.time_text}</dd>
          <dt>근무지</dt><dd>{job.address} <a className="meta" href={`https://map.kakao.com/link/map/${encodeURIComponent(job.title)},${job.lat},${job.lng}`} target="_blank" rel="noreferrer">지도 열기</a></dd>
          {job.break_text && <><dt>휴게</dt><dd>{job.break_text}</dd></>}
          {job.pay_method && <><dt>지급</dt><dd>{job.pay_method}</dd></>}
          <dt>모집</dt><dd>{job.applied_count}/{job.need}명 지원</dd>
          {contact && <><dt>연락처</dt><dd>{contact}</dd></>}
        </dl>
        {job.tags.length > 0 && <div className="tags">{job.tags.map((t) => <span key={t}>{t}</span>)}</div>}
        <p style={{ whiteSpace: "pre-wrap" }}>{job.description}</p>

        {!hasSupabase ? <p className="notice">미리보기에서는 지원할 수 없습니다.</p>
          : mine ? <Link className="btn dark full" href="/mypage">내 공고 지원자 보기</Link>
          : !user ? <Link className="btn full" href={`/login?next=/jobs/${job.id}`}>로그인하고 지원하기</Link>
          : active ? (
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className={`st ${app.status}`}>{STATUS_LABEL[app.status]}</span>
              <Link className="btn line sm" href={`/chat/${app.id}`}>채팅</Link>
              {app.contract && <Link className="btn sm" href={`/contract/${app.id}`}>{app.worker_signed_at ? "근로계약서" : "근로계약서 서명"}</Link>}
              {app.status === "applied" && <button className="btn line sm" disabled={busy} onClick={doCancel}>지원 취소</button>}
            </div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              <textarea className="in" rows={2} placeholder="구인자에게 한마디 (선택) 예: 상하차 경험 2년 있습니다" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={200} />
              <button className="btn full" disabled={busy || full} onClick={doApply}>{full ? "모집 완료" : "바로 지원하기"}</button>
            </div>
          )}
        {note && <p className="ok">{note}</p>}
      </div>
    </div>
  );
}
