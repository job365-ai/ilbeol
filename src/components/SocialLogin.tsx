"use client";
import { useEffect, useState } from "react";
import { SUPABASE_KEY, SUPABASE_URL, sb } from "@/lib/supabase";

type P = "kakao" | "naver" | "google";
const LOOK: Record<P, { label: string; bg: string; fg: string; border?: string; mark: string }> = {
  kakao: { label: "카카오 로그인", bg: "#FEE500", fg: "#191600", mark: "K" },
  naver: { label: "네이버 로그인", bg: "#03C75A", fg: "#fff", mark: "N" },
  google: { label: "Google 계정 선택으로 로그인", bg: "#fff", fg: "#1f1f1f", border: "#dadce0", mark: "G" },
};

// Supabase와 서버에 설정된 로그인만 단추로 보여 줍니다.
export function SocialLogin({ next }: { next: string }) {
  const [on, setOn] = useState<P[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    (async () => {
      const list: P[] = [];
      try {
        const s = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } }).then((r) => r.json());
        if (s?.external?.kakao) list.push("kakao");
        const n = await fetch("/api/login-options").then((r) => r.json()).catch(() => ({}));
        if (n?.naver) list.push("naver");
        if (s?.external?.google) list.push("google");
      } catch { /* 설정을 못 읽으면 단추를 숨김 */ }
      setOn(list);
    })();
  }, []);
  if (!on) return null;
  if (on.length === 0) return <p className="meta" style={{ fontSize: 13 }}>카카오·네이버·구글 로그인은 준비 중입니다. 지금은 이메일로 로그인해 주세요.</p>;

  const go = async (p: P) => {
    setErr("");
    if (p === "naver") { location.href = `/auth/naver?next=${encodeURIComponent(next)}`; return; }
    const { error } = await sb()!.auth.signInWithOAuth({
      provider: p,
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) setErr(error.message);
  };
  return (
    <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
      {on.map((p) => (
        <button key={p} type="button" onClick={() => go(p)} className="btn full"
          style={{ background: LOOK[p].bg, color: LOOK[p].fg, border: LOOK[p].border ? `1px solid ${LOOK[p].border}` : 0, gap: 10 }}>
          <b style={{ width: 22, textAlign: "center" }}>{LOOK[p].mark}</b>{LOOK[p].label}
        </button>
      ))}
      {on.includes("google") && <p className="meta" style={{ margin: 0, fontSize: 13 }}>PC나 휴대폰에 등록된 Google 계정을 골라 로그인합니다.</p>}
      {err && <p className="err">{err}</p>}
      <div className="row" style={{ color: "var(--mute)", fontSize: 13, justifyContent: "center", marginTop: 6 }}>또는 이메일로</div>
    </div>
  );
}
