import Link from "next/link";
import type { Job } from "@/lib/types";
import { CATS, fmtDate, won } from "@/lib/util";

export function JobCard({ j, dist }: { j: Job; dist?: number }) {
  const full = j.applied_count >= j.need;
  return (
    <Link href={`/jobs/${j.id}`} className="job">
      <div className="row">
        <span className="cat" style={{ background: CATS[j.category] ?? CATS["기타"] }}>{j.category}</span>
        {j.urgent && !full && <span className="urgent">급구</span>}
        {full && <span className="urgent" style={{ color: "var(--mute)" }}>모집완료</span>}
        {dist !== undefined && <span className="meta" style={{ marginLeft: "auto" }}>{dist.toFixed(1)}km</span>}
      </div>
      <h3>{j.title}</h3>
      <div className="meta">{j.company} · {fmtDate(j.work_date)} {j.time_text}</div>
      <div className="pay">{won(j.pay)}<small>{j.pay_type}</small></div>
      {j.tags.length > 0 && <div className="tags">{j.tags.map((t) => <span key={t}>{t}</span>)}</div>}
      <div className="bar"><i style={{ width: `${Math.min(100, (j.applied_count / j.need) * 100)}%` }} /></div>
      <div className="meta">{j.applied_count}/{j.need}명 지원</div>
    </Link>
  );
}
