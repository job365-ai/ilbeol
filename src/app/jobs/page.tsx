"use client";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { JobCard } from "@/components/JobCard";
import { DemoNotice } from "@/components/Notice";
import { keyKind } from "@/lib/supabase";
import { useJobs } from "@/lib/useJobs";
import { CATS, dailyPay, dayDiff } from "@/lib/util";

function List() {
  const sp = useSearchParams();
  const { withDist, loading, err } = useJobs();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(sp.get("cat") ?? "전체");
  const [when, setWhen] = useState("전체");
  const [sort, setSort] = useState("거리순");
  const rows = useMemo(() => {
    const r = withDist.filter(({ j }) =>
      (cat === "전체" || j.category === cat) &&
      (when === "전체" || (when === "오늘" && dayDiff(j.work_date) === 0) || (when === "내일" && dayDiff(j.work_date) === 1) || (when === "이번주" && dayDiff(j.work_date) < 7)) &&
      (!q || (j.title + j.company + j.address + j.tags.join()).includes(q)));
    r.sort(sort === "거리순" ? (a, b) => a.d - b.d : sort === "일당순" ? (a, b) => dailyPay(b.j) - dailyPay(a.j) : (a, b) => Number(b.j.urgent) - Number(a.j.urgent) || a.j.work_date.localeCompare(b.j.work_date));
    return r;
  }, [withDist, q, cat, when, sort]);
  return (
    <>
      <h2>전체 구인 목록</h2>
      <DemoNotice />
      <div className="filters">
        <input className="search" type="search" placeholder="업무, 회사, 동네로 검색" value={q} onChange={(e) => setQ(e.target.value.trim())} aria-label="검색" />
        <select value={when} onChange={(e) => setWhen(e.target.value)} aria-label="근무일">{["전체", "오늘", "내일", "이번주"].map((x) => <option key={x}>{x}</option>)}</select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="정렬">{["거리순", "일당순", "급구순"].map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      <div className="chips">{["전체", ...Object.keys(CATS)].map((c) => <button key={c} className={c === cat ? "on" : ""} onClick={() => setCat(c)}>{c}</button>)}</div>
      {err && <p className="err">불러오기 실패: {err} (읽은 키 종류: {keyKind().kind})</p>}
      <p className="meta">{loading ? "불러오는 중…" : `${rows.length}건`}</p>
      {rows.length ? <div className="grid">{rows.map(({ j, d }) => <JobCard key={j.id} j={j} dist={d} />)}</div>
        : !loading && <div className="empty">조건에 맞는 공고가 없습니다.</div>}
    </>
  );
}
export default function Page() { return <Suspense><List /></Suspense>; }
