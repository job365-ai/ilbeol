"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { JobCard } from "@/components/JobCard";
import { useJobs } from "@/lib/useJobs";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false, loading: () => <div className="map" /> });

export default function MapPage() {
  const { withDist, pos, posStatus } = useJobs();
  const [radius, setRadius] = useState(5);
  const near = withDist.filter(({ d }) => d <= radius).sort((a, b) => a.d - b.d);
  return (
    <>
      <h2>내 주변 일자리 지도 <small>{posStatus === "denied" ? "위치 권한 없음 · 서울시청 기준" : posStatus === "wait" ? "위치 확인 중…" : "현재 위치 기준"}</small></h2>
      <div className="chips">{[3, 5, 10, 30].map((r) => <button key={r} className={r === radius ? "on" : ""} onClick={() => setRadius(r)}>{r}km</button>)}</div>
      <div className="mapwrap">
        <MapView jobs={near.map((x) => x.j)} pos={pos} radius={radius} />
        <div className="side">{near.length ? near.map(({ j, d }) => <JobCard key={j.id} j={j} dist={d} />) : <div className="empty">반경 {radius}km 안에 공고가 없습니다.</div>}</div>
      </div>
    </>
  );
}
