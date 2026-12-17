"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { completeSignup, getProfile } from "@/lib/data";
import { BRAND } from "@/lib/brand";
import { useAuth } from "@/lib/useAuth";

const ROLES = [
  ["worker", "구직자", "일자리 찾기"],
  ["employer", "구인자", "작업자 모집"],
  ["both", "둘 다 사용", "통합 계정"],
] as const;

function how(u: { app_metadata?: { provider?: string }; user_metadata?: { provider?: string }; email?: string; phone?: string }) {
  const p = u.user_metadata?.provider || u.app_metadata?.provider;
  return p === "kakao" ? "카카오" : p === "naver" ? "네이버" : p === "google" ? "구글" : p === "phone" ? "휴대폰" : "이메일";
}

function Register() {
  const { user, ready } = useAuth();
  const router = useRouter();
  const raw = useSearchParams().get("next") || "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("worker");
  const [ag, setAg] = useState({ terms: false, privacy: false, location: false, marketing: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!user) return;
    const m = user.user_metadata ?? {};
    getProfile(user.id).then((p) => {
      setName(p.name || m.name || m.full_name || m.nickname || "");
      setPhone(p.phone || user.phone || "");
      if (p.role) setRole(p.role);
    });
  }, [user]);

  if (!ready) return null;
  const all = ag.terms && ag.privacy && ag.location && ag.marketing;
  const setAll = (v: boolean) => setAg({ terms: v, privacy: v, location: v, marketing: v });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!user) { router.push(`/login?next=${encodeURIComponent("/register")}`); return; }
    if (!ag.terms || !ag.privacy) { setErr("필수 약관에 동의해 주세요."); return; }
    const digits = phone.replace(/\D/g, "");
    if (!/^01\d{8,9}$/.test(digits)) { setErr("휴대폰 번호를 확인해 주세요. 예: 010-1234-5678"); return; }
    setBusy(true);
    try {
      await completeSignup(user.id, { name: name.trim(), phone: digits.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3"), role, location: ag.location, marketing: ag.marketing });
      router.replace(role === "employer" && next === "/" ? "/post" : next);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <form className="panel" onSubmit={submit} style={{ maxWidth: 520, margin: "24px auto 0", display: "grid", gap: 18 }}>
      <div>
        <h1 style={{ fontSize: 28, margin: "0 0 4px" }}>{BRAND.name} 시작하기</h1>
        <p className="meta" style={{ margin: 0 }}>안전한 직거래를 위해 본인 확인 후 가입이 진행됩니다.</p>
      </div>

      <section>
        <h3 style={{ margin: "0 0 8px" }}>1. 본인 확인</h3>
        {user ? <p className="ok" style={{ margin: 0 }}>{how(user)} 계정으로 확인되었습니다{user.email ? ` (${user.email})` : ""}.</p>
          : <Link className="btn full" href={`/login?next=${encodeURIComponent("/register")}`}>카카오 · 네이버 · 구글 · 이메일로 확인하기</Link>}
      </section>

      <section style={{ display: "grid", gap: 10 }}>
        <h3 style={{ margin: 0 }}>2. 회원 기본정보</h3>
        <label style={{ display: "grid", gap: 4, fontSize: 14, fontWeight: 500 }}>이름
          <input id="rname" className="in" required maxLength={20} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label style={{ display: "grid", gap: 4, fontSize: 14, fontWeight: 500 }}>휴대폰 번호
          <input id="rphone" className="in" required type="tel" inputMode="tel" autoComplete="tel" placeholder="010-1234-5678" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <span className="meta">채용이 확정되면 구인자에게 보입니다.</span></label>
      </section>

      <section>
        <h3 style={{ margin: "0 0 4px" }}>3. 시작 역할</h3>
        <p className="meta" style={{ margin: "0 0 8px" }}>가입 후 마이페이지에서 언제든 바꿀 수 있습니다.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
          {ROLES.map(([v, t, d]) => (
            <button key={v} type="button" onClick={() => setRole(v)} aria-pressed={role === v} className="btn line"
              style={{ flexDirection: "column", minHeight: 76, borderColor: role === v ? "var(--hon)" : undefined, boxShadow: role === v ? "inset 0 0 0 2px var(--hon)" : undefined }}>
              <b>{t}</b><span className="meta" style={{ fontWeight: 400 }}>{d}</span>
            </button>))}
        </div>
      </section>

      <section style={{ display: "grid", gap: 8 }}>
        <label className="row" style={{ fontWeight: 700, borderBottom: "1px solid var(--line)", paddingBottom: 8 }}>
          <input type="checkbox" style={{ width: 22, height: 22 }} checked={all} onChange={(e) => setAll(e.target.checked)} />전체 약관 동의</label>
        {([["terms", "서비스 이용약관 동의", "필수", "/terms"], ["privacy", "개인정보 처리방침 동의", "필수", "/terms#privacy"],
          ["location", "위치기반 서비스 이용약관 동의", "선택", "/terms#location"], ["marketing", "마케팅 정보 수신 동의", "선택", "/terms#marketing"]] as const).map(([k, t, req, href]) => (
          <label key={k} className="row">
            <input type="checkbox" style={{ width: 20, height: 20 }} checked={ag[k]} onChange={(e) => setAg({ ...ag, [k]: e.target.checked })} />
            <span>{t} <span className={req === "필수" ? "urgent" : "meta"}>[{req}]</span></span>
            <Link href={href} target="_blank" className="meta" style={{ marginLeft: "auto" }}>보기</Link>
          </label>))}
      </section>

      {err && <p className="err" style={{ margin: 0 }}>{err}</p>}
      <button className="btn full" disabled={busy || !user}>회원가입 완료</button>
      <p className="meta" style={{ textAlign: "center", margin: 0 }}>이미 계정이 있으신가요? <Link href="/login" style={{ color: "var(--co)", fontWeight: 700 }}>로그인하기</Link></p>
    </form>
  );
}
export default function Page() { return <Suspense><Register /></Suspense>; }
