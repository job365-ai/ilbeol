"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { JobCard } from "@/components/JobCard";
import { DemoNotice } from "@/components/Notice";
import { Radar } from "@/components/Radar";
import { BRAND } from "@/lib/brand";
import { keyKind } from "@/lib/supabase";
import { useJobs } from "@/lib/useJobs";
import { CATS, dayDiff } from "@/lib/util";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="map" style={{ height: "320px" }} /> });

export default function Home() {
  const { withDist, pos, posStatus, loading, err } = useJobs();
  const [radius, setRadius] = useState(5);
  const open = withDist.filter(({ j }) => j.applied_count < j.need);
  const near = open.filter(({ d }) => d <= radius).sort((a, b) => Number(b.j.urgent) - Number(a.j.urgent) || a.d - b.d);
  return (
    <>
      <section className="hero"><div className="hin"><div>
        <span className="badge">중개수수료 0% · 실시간 직거래</span>
        <h1>오늘 일할 곳,<br />{BRAND.name}에서 바로 찾기</h1>
        <p>내 주변 단기·일용직 공고를 거리순으로 보고 한 번에 지원하세요. 구인자는 1분이면 공고를 올릴 수 있습니다.</p>
        <div className="ctas">
          <Link className="btn" href="/map">주변 일자리 지도</Link>
          <Link className="btn ghost" href="/post">구인 공고 올리기</Link>
        </div>
        <div className="stats">
          <div><b>{near.length}</b><span>반경 {radius}km 모집중</span></div>
          <div><b>{open.filter(({ j }) => dayDiff(j.work_date) === 0).length}</b><span>오늘 근무</span></div>
          <div><b>{open.filter(({ j }) => j.urgent).length}</b><span>급구 공고</span></div>
        </div>
      </div>
      <div className="radar">
        <Radar jobs={open.map((x) => x.j)} pos={pos} radius={radius} />
        <div className="rctl">{[3, 5, 10].map((r) => <button key={r} className={r === radius ? "on" : ""} onClick={() => setRadius(r)}>{r}km</button>)}</div>
      </div></div>
      </section>
      <DemoNotice />
      <h2>지금 모집 중인 주변 일자리
        <small>{posStatus === "wait" ? "위치 확인 중…" : posStatus === "denied" ? "위치 권한 없음 · 서울시청 기준" : `반경 ${radius}km`}</small>
        <Link className="more" href="/jobs">전체보기</Link>
      </h2>
      {err && <p className="err">불러오기 실패: {err} (읽은 키 종류: {keyKind().kind})</p>}
      {loading ? <div className="empty">불러오는 중…</div>
        : near.length ? <div className="grid">{near.slice(0, 6).map(({ j, d }) => <JobCard key={j.id} j={j} dist={d} />)}</div>
        : <div className="empty">현재 반경 {radius}km 안에 모집 중인 일자리가 없습니다.<br /><br /><Link className="btn line" href="/jobs">전체 구인 목록 보기</Link></div>}
      <h2>내 주변 일자리 지도<Link className="more" href="/map">크게 보기</Link></h2>
      <MapView jobs={near.map((x) => x.j)} pos={pos} radius={radius} height="320px" />
      <h2>업종별로 찾기</h2>
      <div className="chips">{Object.keys(CATS).map((c) => <Link key={c} href={`/jobs?cat=${encodeURIComponent(c)}`}>{c}</Link>)}</div>
    </>
  );
}
