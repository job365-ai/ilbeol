"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { NeedLogin } from "@/components/NeedLogin";
import { type Applicant, applicantsFor, getProfile, myJobs, saveProfile, setAppStatus, setJobClosed } from "@/lib/data";
import { sb } from "@/lib/supabase";
import type { AppStatus, Job } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";
import { STATUS_LABEL, fmtDate, won } from "@/lib/util";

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
        </div>
      ))}
    </div>
  );
}

export default function MyPage() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [p, setP] = useState({ name: "", phone: "" });
  const [saved, setSaved] = useState("");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const reload = () => user && myJobs(user.id).then(setJobs);
  useEffect(() => { if (user) { getProfile(user.id).then(setP); reload(); } }, [user]); // eslint-disable-line
  if (!ready) return null;
  if (!user) return <NeedLogin next="/mypage" what="마이페이지" />;

  return (
    <>
      <h2>마이페이지 <small>{user.email ?? user.phone}</small></h2>
      <form className="panel form" onSubmit={async (e) => { e.preventDefault(); try { await saveProfile(user.id, p); setSaved("저장했습니다."); } catch (er) { setSaved((er as Error).message); } }}>
        <label>이름<input id="name" required maxLength={20} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>
        <label>휴대폰<input id="phone" type="tel" maxLength={20} value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} /></label>
        <div className="w row"><button className="btn dark">프로필 저장</button><span className="meta">{saved || "지원하면 구인자에게 이름과 휴대폰이 보입니다."}</span></div>
      </form>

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
