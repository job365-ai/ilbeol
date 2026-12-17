"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { NeedLogin } from "@/components/NeedLogin";
import { getApplication, markRead, signContract } from "@/lib/data";
import type { Application, Job } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";
import { fmtDate, won } from "@/lib/util";

const dt = (s?: string | null) => (s ? new Date(s).toLocaleString("ko-KR") : "");

export default function ContractPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const { user, ready } = useAuth();
  const [a, setA] = useState<(Application & { job: Job | null }) | null | undefined>();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => getApplication(id).then(setA).catch((e) => setErr(e.message));
  useEffect(() => { if (user) { load(); markRead(user.id, `/contract/${id}`); } }, [user, id]); // eslint-disable-line

  if (!ready) return null;
  if (!user) return <NeedLogin next={`/contract/${id}`} what="근로계약서" />;
  if (a === undefined) return <div className="empty" style={{ marginTop: 20 }}>불러오는 중…</div>;
  if (!a) return <div className="empty" style={{ marginTop: 20 }}>볼 수 없는 계약서입니다.</div>;
  const c = a.contract;
  if (!c) return <div className="empty" style={{ marginTop: 20 }}>채용이 확정되면 근로계약서가 만들어집니다.</div>;
  const role = a.user_id === user.id ? "worker" : "owner";
  const mySigned = role === "worker" ? a.worker_signed_at : a.employer_signed_at;
  const sign = async () => {
    setBusy(true); setErr("");
    try { await signContract(id, role); await load(); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  return (
    <>
      <div className="row noprint" style={{ marginTop: 16 }}>
        <Link href={role === "worker" ? "/applications" : "/mypage"} className="meta">← 돌아가기</Link>
        <Link href={`/chat/${id}`} className="btn line sm" style={{ marginLeft: "auto" }}>채팅</Link>
        <button className="btn line sm" onClick={() => window.print()}>인쇄 · PDF 저장</button>
      </div>
      <article className="doc">
        <h1>일용 근로계약서</h1>
        <table><tbody>
          <tr><th>사업주</th><td>{c.company}</td></tr>
          <tr><th>근로자</th><td>{c.worker_name || "(이름 미등록)"} {c.worker_phone && `· ${c.worker_phone}`}</td></tr>
          <tr><th>근로계약기간</th><td>{fmtDate(c.work_date)} 하루 (일용)</td></tr>
          <tr><th>근무장소</th><td>{c.address}</td></tr>
          <tr><th>업무내용</th><td>{c.duty}{c.description && <><br /><span style={{ color: "#555" }}>{c.description}</span></>}</td></tr>
          <tr><th>근로시간</th><td>{c.time_text}</td></tr>
          <tr><th>휴게시간</th><td>{c.break_text || "근로기준법 제54조에 따라 부여"}</td></tr>
          <tr><th>임금</th><td>{c.pay_type} {won(c.pay)}</td></tr>
          <tr><th>임금 지급방법</th><td>{c.pay_method || "근로자 명의 계좌로 지급"}</td></tr>
          <tr><th>휴일 · 휴가</th><td>근로기준법에서 정하는 바에 따름</td></tr>
          <tr><th>기타</th><td>이 계약에 정하지 않은 사항은 근로기준법령에 따른다.</td></tr>
        </tbody></table>
        <div className="sig">
          <div><b>사업주</b> {c.company}<br />{a.employer_signed_at ? <span className="stamp">전자서명 {dt(a.employer_signed_at)}</span> : <span style={{ color: "#888" }}>서명 전</span>}</div>
          <div><b>근로자</b> {c.worker_name}<br />{a.worker_signed_at ? <span className="stamp">전자서명 {dt(a.worker_signed_at)}</span> : <span style={{ color: "#888" }}>서명 전</span>}</div>
        </div>
        <p style={{ fontSize: 13, color: "#666", marginTop: 14 }}>
          계약 내용은 채용확정 시점({dt(c.made_at)})의 공고 내용으로 고정됩니다. 근로기준법 제17조의 명시 사항(임금, 근로시간, 휴일, 연차유급휴가, 근무장소와 업무)을 담았습니다. 사업장 사정에 맞는지 확인하고, 필요하면 고용노동부 표준근로계약서를 함께 쓰세요.
        </p>
      </article>
      <div className="noprint" style={{ maxWidth: 760, margin: "0 auto" }}>
        {mySigned ? <p className="ok">서명을 마쳤습니다.</p>
          : <button className="btn full" disabled={busy} onClick={sign}>위 내용에 동의하고 {role === "worker" ? "근로자" : "사업주"}로 서명</button>}
        {err && <p className="err">{err}</p>}
      </div>
    </>
  );
}
