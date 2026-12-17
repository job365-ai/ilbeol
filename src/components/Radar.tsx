"use client";
import { useRouter } from "next/navigation";
import type { Job } from "@/lib/types";
import { CATS, km, won } from "@/lib/util";
import type { Pos } from "@/lib/usePos";

// 내 위치를 가운데 두고, 공고까지의 거리와 방향을 원형으로 보여 주는 지도
export function Radar({ jobs, pos, radius }: { jobs: Job[]; pos: Pos; radius: number }) {
  const router = useRouter();
  const W = 400, c = W / 2, sc = (c - 24) / radius;
  const pins = jobs.map((j) => {
    const d = km(pos, j);
    const a = Math.atan2((j.lng - pos.lng) * Math.cos((pos.lat * Math.PI) / 180), j.lat - pos.lat); // 북쪽 기준 방향
    return { j, d, x: c + Math.sin(a) * d * sc, y: c - Math.cos(a) * d * sc };
  }).filter((p) => p.d <= radius);
  const rings = [radius / 3, (radius * 2) / 3, radius];
  return (
    <svg viewBox={`0 0 ${W} ${W}`} role="img" aria-label="내 위치 기준 주변 공고 거리 지도" style={{ width: "100%", height: "auto", display: "block" }}>
      <defs>
        <radialGradient id="rdg"><stop offset="0" stopColor="#3a3220" /><stop offset="1" stopColor="#1d1a12" /></radialGradient>
      </defs>
      <circle cx={c} cy={c} r={c - 6} fill="url(#rdg)" stroke="#ffc21a40" />
      {rings.map((r) => (
        <g key={r}>
          <circle cx={c} cy={c} r={r * sc} fill="none" stroke="#ffffff30" strokeDasharray="4 6" />
          <text x={c + 4} y={c - r * sc + 16} fill="#d9d4c3" fontSize="13">{+r.toFixed(1)}km</text>
        </g>
      ))}
      <line x1={c} y1={20} x2={c} y2={W - 20} stroke="#ffffff18" />
      <line x1={20} y1={c} x2={W - 20} y2={c} stroke="#ffffff18" />
      <text x={c} y={16} textAnchor="middle" fill="#d9d4c3" fontSize="12">북</text>
      {pins.map(({ j, x, y }) => (
        <g key={j.id} style={{ cursor: "pointer" }} tabIndex={0} role="link" aria-label={j.title}
          onClick={() => router.push(`/jobs/${j.id}`)} onKeyDown={(e) => e.key === "Enter" && router.push(`/jobs/${j.id}`)}>
          <title>{`${j.title} · ${won(j.pay)} ${j.pay_type}`}</title>
          <circle cx={x} cy={y} r={j.urgent ? 11 : 9} fill={CATS[j.category] ?? "#495057"} stroke="#fff" strokeWidth={2.5} />
          <text x={x} y={y - 15} textAnchor="middle" fill="#fff" fontSize="12" fontWeight={700}>
            {j.pay_type === "시급" ? `${j.pay / 1000}천/h` : `${Math.round(j.pay / 1000) / 10}만`}
          </text>
        </g>
      ))}
      <circle cx={c} cy={c} r={16} fill="#ffc21a" opacity={0.3} />
      <circle cx={c} cy={c} r={8} fill="#ffc21a" stroke="#1d1a12" strokeWidth={3} />
      <text x={c} y={c + 30} textAnchor="middle" fill="#ffc21a" fontSize="13" fontWeight={700}>내 위치</text>
    </svg>
  );
}
