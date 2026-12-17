"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NeedLogin } from "@/components/NeedLogin";
import { myApplications } from "@/lib/data";
import { useAuth } from "@/lib/useAuth";
import { STATUS_LABEL, fmtDate, won } from "@/lib/util";

type Row = Awaited<ReturnType<typeof myApplications>>[number];

export default function Apps() {
  const { user, ready } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (user) myApplications(user.id).then(setRows).catch((e) => setErr(e.message)); }, [user]);
  if (!ready) return null;
  if (!user) return <NeedLogin next="/applications" what="지원 내역" />;
  return (
    <>
      <h2>지원 내역 <small>{rows?.length ?? 0}건</small></h2>
      {err && <p className="err">{err}</p>}
      {rows === null ? <div className="empty">불러오는 중…</div>
        : rows.length === 0 ? <div className="empty">아직 지원한 공고가 없습니다.<br /><br /><Link className="btn" href="/jobs">공고 둘러보기</Link></div>
        : <div style={{ display: "grid", gap: 10 }}>{rows.map((a) => (
            <Link key={a.id} href={a.contract && !a.worker_signed_at ? `/contract/${a.id}` : `/jobs/${a.job_id}`} className="job" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <div><h3>{a.job?.title ?? "삭제된 공고"}</h3>
                {a.job && <div className="meta">{a.job.company} · {fmtDate(a.job.work_date)} {a.job.time_text} · {won(a.job.pay)} {a.job.pay_type}</div>}</div>
              <span className={`st ${a.status}`}>{a.contract && !a.worker_signed_at ? "계약서 서명 필요" : STATUS_LABEL[a.status]}</span>
            </Link>))}</div>}
    </>
  );
}
