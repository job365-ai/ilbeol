"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { NeedLogin } from "@/components/NeedLogin";
import { type Applicant, applicantsFor, getProfile, myApplications, myJobs, recordPay, saveProfile, setAppStatus, setJobClosed } from "@/lib/data";
import { sb } from "@/lib/supabase";
import type { AppStatus, Job } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";
import { STATUS_LABEL, dailyPay, fmtDate, won } from "@/lib/util";

function PayBox({ a, job, onDone }: { a: Applicant; job: Job; onDone: () => void }) {
  const [v, setV] = useState(String(a.paid_amount ?? dailyPay(job)));
  if (a.paid_at) return <span className="meta">지급 {won(a.paid_amount ?? 0)} · {new Date(a.paid_at).toLocaleDateString("ko-KR")} <button className="btn line sm" onClick={async () => { await recordPay(a.id, null); onDone(); }}>취소</button></span>;
  return (
    <span className="row">
      <input className="in" style={{ width: 120, minHeight: 38, padding: "6px 8px" }} inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} aria-label="지급액" />
      <button className="btn sm" onClick={async () => { if (+v > 0) { await recordPay(a.id, +v); onDone(); } }}>지급 기록</button>
    </span>
  );
}

function Applicants({ job, onChange }: { job: Job; onChange: () => void }) {
  const [list, setList] = useState<Applicant[] | null>(null);
  const load = () => applicantsFor(job.id).then(setList);
  useEffect(() => { load(); }, [job.id]); // eslint-disable-line
  const set = async (id: number, s: AppStatus) => { await setAppStatus(id, s); await load(); onChange(); };
  if (!list) return <p className="meta">불러오는 중…</p>;
  if (!list.length) return <p className="meta">아직 지원자가 없습니다.</p>;
  return (
    <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
      {list.map((a) => (
        <div key={a.id} className="row" style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
          <div style={{ flex: "1 1 160px" }}><b>{a.profile?.name || "이름 미등록"}</b> <span className="meta">{a.profile?.phone}</span>
            {a.message && <div className="meta">“{a.message}”</div>}</div>
          <span className={`st ${a.status}`}>{STATUS_LABEL[a.status]}</span>
          {a.status === "applied" && <><button className="btn sm" onClick={() => set(a.id, "confirmed")}>채용확정</button><button className="btn line sm" onClick={() => set(a.id, "rejected")}>거절</button></>}
          {a.status === "confirmed" && <button className="btn line sm" onClick={() => set(a.id, "done")}>근무완료</button>}
          <Link className="btn line sm" href={`/chat/${a.id}`}>채팅</Link>
          {a.contract && <Link className="btn line sm" href={`/contract/${a.id}`}>계약서{a.employer_signed_at ? "" : " 서명"}{a.worker_signed_at ? " ✓" : ""}</Link>}
          {(a.status === "confirmed" || a.status === "done") && <PayBox a={a} job={job} onDone={load} />}
        </div>
      ))}
    </div>
  );
}

export default function MyPage() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [p, setP] = useState<{ name: string; phone: string; role?: string }>({ name: "", phone: "", role: "worker" });
  const [saved, setSaved] = useState("");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [work, setWork] = useState<Awaited<ReturnType<typeof myApplications>>>([]);
  const reload = () => user && myJobs(user.id).then(setJobs);
  useEffect(() => { if (user) { getProfile(user.id).then((x) => setP({ name: x.name, phone: x.phone, role: x.role ?? "worker" })); reload(); myApplications(user.id).then((r) => setWork(r.filter((a) => a.status === "confirmed" || a.status === "done"))); } }, [user]); // eslint-disable-line
  if (!ready) return null;
  if (!user) return <NeedLogin next="/mypage" what="마이페이지" />;

  return (
    <>
      <h2>마이페이지 <small>{user.email ?? user.phone}</small></h2>
      <form className="panel form" onSubmit={async (e) => { e.preventDefault(); try { await saveProfile(user.id, p); setSaved("저장했습니다."); } catch (er) { setSaved((er as Error).message); } }}>
        <label>이름<input id="name" required maxLength={20} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
        <label>휴대폰<input id="phone" type="tel" maxLength={20} value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} /></label>
        <label>역할<select id="role" value={p.role} onChange={(e) => setP({ ...p, role: e.target.value })}>
          <option value="worker">구직자 (일자리 찾기)</option><option value="employer">구인자 (작업자 모집)</option><option value="both">둘 다 사용</option></select></label>
        <div className="w row"><button className="btn dark">프로필 저장</button><span className="meta">{saved || "지원하면 구인자에게 이름과 휴대폰이 보입니다."}</span></div>
      </form>

      <h2>근무 · 정산 내역 <small>채용확정 이후</small></h2>
      {work.length === 0 ? <div className="empty">아직 근무 내역이 없습니다.</div> : (
        <div className="panel">
          <div className="stats" style={{ marginTop: 0, maxWidth: "none" }}>
            <div style={{ background: "var(--chip)" }}><b style={{ color: "var(--ink)" }}>{work.length}건</b><span className="meta">근무(예정 포함)</span></div>
            <div style={{ background: "var(--chip)" }}><b style={{ color: "var(--ink)" }}>{won(work.reduce((t, a) => t + (a.paid_amount ?? 0), 0))}</b><span className="meta">지급 받음</span></div>
            <div style={{ background: "var(--chip)" }}><b style={{ color: "var(--co)" }}>{won(work.filter((a) => !a.paid_at && a.job).reduce((t, a) => t + dailyPay(a.job!), 0))}</b><span className="meta">받을 예정(공고 기준)</span></div>
          </div>
          <div style={{ display: "grid", gap: 6, marginTop: 12 }}>{work.map((a) => (
            <div key={a.id} className="row" style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
              <div style={{ flex: "1 1 200px" }}><b>{a.job?.title}</b><div className="meta">{a.job && `${fmtDate(a.job.work_date)} · ${a.job.company}`}</div></div>
              <span className={`st ${a.status}`}>{STATUS_LABEL[a.status]}</span>
              <span className="meta">{a.paid_at ? `지급 ${won(a.paid_amount ?? 0)}` : "지급 전"}</span>
              {a.contract && <Link className="btn line sm" href={`/contract/${a.id}`}>계약서</Link>}
            </div>))}</div>
        </div>)}

      <h2>내가 올린 공고 <small>{jobs?.length ?? 0}건</small><Link className="more" href="/post">새 공고</Link></h2>
      {jobs === null ? <div className="empty">불러오는 중…</div> : jobs.length === 0 ? <div className="empty">올린 공고가 없습니다.</div> :
        <div style={{ display: "grid", gap: 10 }}>{jobs.map((j) => (
          <div key={j.id} className="job">
            <div className="row"><h3 style={{ flex: 1 }}><Link href={`/jobs/${j.id}`}>{j.title}</Link></h3>{j.closed && <span className="st">마감</span>}</div>
            <div className="meta">{fmtDate(j.work_date)} {j.time_text} · {won(j.pay)} {j.pay_type} · {j.applied_count}/{j.need}명</div>
            <div className="row">
              <button className="btn line sm" onClick={() => setOpenId(openId === j.id ? null : j.id)}>{openId === j.id ? "지원자 닫기" : "지원자 보기"}</button>
              <button className="btn line sm" onClick={async () => { await setJobClosed(j.id, !j.closed); reload(); }}>{j.closed ? "다시 모집" : "모집 마감"}</button>
            </div>
            {openId === j.id && <Applicants job={j} onChange={reload} />}
          </div>))}</div>}

      <div style={{ marginTop: 24 }}><button className="btn line" onClick={async () => { await sb()!.auth.signOut(); router.replace("/"); }}>로그아웃</button></div>
    </>
  );
}
