"use client";
import { useEffect, useState } from "react";
import { DEFAULT_POS } from "./util";

export type Pos = { lat: number; lng: number; real: boolean };

export function usePos() {
  const [pos, setPos] = useState<Pos>({ ...DEFAULT_POS, real: false });
  const [status, setStatus] = useState<"wait" | "ok" | "denied">("wait");
  useEffect(() => {
    if (!navigator.geolocation) { setStatus("denied"); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude, real: true }); setStatus("ok"); },
      () => setStatus("denied"),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }, []);
  return { pos, status };
}
