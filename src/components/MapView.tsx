"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Job } from "@/lib/types";
import { CATS, won } from "@/lib/util";
import type { Pos } from "@/lib/usePos";
import "leaflet/dist/leaflet.css";

// 지금은 API 키가 필요 없는 공개 지도(CARTO, 실패하면 OpenStreetMap)를 씁니다.
// 나중에 카카오 지도로 바꿀 때는 이 파일만 바꾸면 됩니다 (props: jobs, pos, radius).
const TILES = [
  { url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", attr: "&copy; OpenStreetMap &copy; CARTO", sub: "abcd" },
  { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attr: "&copy; OpenStreetMap", sub: "" },
];

export default function MapView({ jobs, pos, radius, height }: { jobs: Job[]; pos: Pos; radius: number; height?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const LRef = useRef<typeof import("leaflet") | null>(null);
  const router = useRouter();

  // 지도는 한 번만 만듭니다.
  useEffect(() => {
    let dead = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (dead || !el.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(el.current, { zoomControl: true }).setView([pos.lat, pos.lng], 13);
      let i = 0, errors = 0;
      const add = () => {
        const t = TILES[i];
        const layer = L.tileLayer(t.url, { maxZoom: 19, attribution: t.attr, subdomains: t.sub || "abc" }).addTo(map);
        layer.on("tileerror", () => {
          if (++errors > 4 && i < TILES.length - 1) { map.removeLayer(layer); i++; errors = 0; add(); }
        });
      };
      add();
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      // 화면 배치가 끝난 뒤 크기를 다시 잡습니다(회색 화면 방지).
      setTimeout(() => { map.invalidateSize(); drawRef.current(); }, 200);
      const ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(el.current);
      (map as unknown as { _ro?: ResizeObserver })._ro = ro;
      drawRef.current();
    })();
    return () => {
      dead = true;
      const m = mapRef.current as unknown as { _ro?: ResizeObserver } | null;
      m?._ro?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []); // eslint-disable-line

  // 위치·반경·공고가 바뀌면 표시만 다시 그립니다.
  const draw = () => {
    const L = LRef.current, map = mapRef.current, g = layerRef.current;
    if (!L || !map || !g) return;
    g.clearLayers();
    L.circle([pos.lat, pos.lng], { radius: radius * 1000, color: "#e8590c", weight: 1, fillOpacity: 0.04 }).addTo(g);
    L.marker([pos.lat, pos.lng], { icon: L.divIcon({ className: "", html: '<div class="mepin"></div>', iconSize: [18, 18] }) })
      .addTo(g).bindTooltip("내 위치");
    for (const j of jobs) {
      const m = L.marker([j.lat, j.lng], {
        icon: L.divIcon({ className: "", html: `<div class="pinx" style="background:${CATS[j.category] ?? "#495057"}"></div>`, iconSize: [26, 26] }),
        title: j.title,
      }).addTo(g);
      const tip = document.createElement("div");
      tip.textContent = `${j.title} · ${won(j.pay)} ${j.pay_type}`;
      m.bindTooltip(tip);
      m.on("click", () => router.push(`/jobs/${j.id}`));
    }
    map.fitBounds(L.latLng(pos.lat, pos.lng).toBounds(radius * 2000), { animate: false });
  };
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const sig = jobs.map((j) => j.id).join(",");
  useEffect(() => { draw(); }, [sig, pos.lat, pos.lng, radius]); // eslint-disable-line

  return <div ref={el} className="map" style={height ? { height } : undefined} role="region" aria-label="주변 일자리 지도" />;
}
