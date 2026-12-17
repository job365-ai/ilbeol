"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { hasSupabase, sb } from "@/lib/supabase";

function toE164(p: string) {
  const d = p.replace(/\D/g, "");
  return d.startsWith("0") ? "+82" + d.slice(1) : "+" + d;
}

function Login() {
  const router = useRouter();
  const raw = useSearchParams().get("next") || "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const phone = BRAND.authMethod === "phone";
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!hasSupabase) return <div className="notice" style={{ marginTop: 20 }}>Supabase를 연결하면 로그인할 수 있습니다.</div>;

  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const r = phone ? await sb()!.auth.signInWithOtp({ phone: toE164(id) })
                    : await sb()!.auth.signInWithOtp({ email: id.trim(), options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    setBusy(false);
    if (r.error) setErr(r.error.message); else setSent(true);
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const r = phone ? await sb()!.auth.verifyOtp({ phone: toE164(id), token: code.trim(), type: "sms" })
                    : await sb()!.auth.verifyOtp({ email: id.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (r.error) setErr(r.error.message); else router.replace(next);
  };

  return (
    <div className="panel" style={{ maxWidth: 420, margin: "28px auto 0" }}>
      <h1 style={{ fontSize: 28 }}>{BRAND.name} 시작하기</h1>
      <p className="meta">{phone ? "휴대폰으로 받은 인증번호를 넣으면" : "이메일로 받은 로그인 링크를 누르면"} 가입과 로그인이 한 번에 됩니다.</p>
      {!sent ? (
        <form onSubmit={send} style={{ display: "grid", gap: 10 }}>
          <input id="loginId" className="in" required type={phone ? "tel" : "email"} inputMode={phone ? "tel" : "email"} autoComplete={phone ? "tel" : "email"}
            placeholder={phone ? "010-1234-5678" : "you@example.com"} value={id} onChange={(e) => setId(e.target.value)} />
          <button className="btn full" disabled={busy}>인증번호 받기</button>
        </form>
      ) : (
        <form onSubmit={verify} style={{ display: "grid", gap: 10 }}>
          <p className="ok">{phone ? `${id}(으)로 인증번호를 보냈습니다.` : `${id}(으)로 로그인 메일을 보냈습니다. 메일의 Sign in 링크를 이 브라우저에서 누르면 바로 로그인됩니다.`}</p>
          {!phone && <p className="meta">메일이 안 보이면 스팸함을 확인하세요. 메일에 숫자 인증번호가 있으면 아래에 넣어도 됩니다.</p>}
          <input id="otp" className="in" required inputMode="numeric" autoComplete="one-time-code" placeholder="인증번호 6자리" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn full" disabled={busy}>확인</button>
          <button type="button" className="btn line full" onClick={() => { setSent(false); setCode(""); }}>다시 입력</button>
        </form>
      )}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
