"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Job } from "@/lib/types";
import { CATS, won } from "@/lib/util";
import type { Pos } from "@/lib/usePos";
import "leaflet/dist/leaflet.css";

export default function MapView({ jobs, pos, radius }: { jobs: Job[]; pos: Pos; radius: number }) {
  const el = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let dead = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (dead || !el.current) return;
      map = L.map(el.current).setView([pos.lat, pos.lng], radius <= 3 ? 14 : radius <= 5 ? 13 : 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: "&copy; OpenStreetMap",
      }).addTo(map);
      L.circle([pos.lat, pos.lng], { radius: radius * 1000, color: "#e8590c", weight: 1, fillOpacity: 0.04 }).addTo(map);
      L.marker([pos.lat, pos.lng], { icon: L.divIcon({ className: "", html: '<div class="mepin"></div>', iconSize: [18, 18] }) })
        .addTo(map).bindTooltip("내 위치");
      for (const j of jobs) {
        const m = L.marker([j.lat, j.lng], {
          icon: L.divIcon({ className: "", html: `<div class="pinx" style="background:${CATS[j.category] ?? "#495057"}"></div>`, iconSize: [26, 26] }),
          title: j.title,
        }).addTo(map);
        const tip = document.createElement("div");
        tip.textContent = `${j.title} · ${won(j.pay)} ${j.pay_type}`;
        m.bindTooltip(tip);
        m.on("click", () => router.push(`/jobs/${j.id}`));
      }
    })();
    return () => { dead = true; map?.remove(); };
  }, [jobs, pos.lat, pos.lng, radius, router]);
  return <div ref={el} className="map" role="region" aria-label="주변 일자리 지도" />;
}
