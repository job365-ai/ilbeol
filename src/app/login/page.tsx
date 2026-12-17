"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { hasSupabase, sb } from "@/lib/supabase";
import { SocialLogin } from "@/components/SocialLogin";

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
  const [err, setErr] = useState(useSearchParams().get("err") ?? "");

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
      <p className="meta">처음이면 가입, 이미 가입했으면 로그인이 한 번에 됩니다.</p>
      {!sent && <SocialLogin next={next} />}
      {!sent ? (
        <form onSubmit={send} style={{ display: "grid", gap: 10 }}>
          <input id="loginId" className="in" required type={phone ? "tel" : "email"} inputMode={phone ? "tel" : "email"} autoComplete={phone ? "tel" : "email"}
            placeholder={phone ? "010-1234-5678" : "you@example.com"} value={id} onChange={(e) => setId(e.target.value)} />
          <button className="btn full" disabled={busy}>{phone ? "인증번호 받기" : "로그인 메일 받기"}</button>
        </form>
      ) : (
        phone ? (
          <form onSubmit={verify} style={{ display: "grid", gap: 10 }}>
            <p className="ok">{id}(으)로 인증번호를 보냈습니다.</p>
            <input id="otp" className="in" required inputMode="numeric" autoComplete="one-time-code" placeholder="인증번호 6자리" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn full" disabled={busy}>확인</button>
            <button type="button" className="btn line full" onClick={() => { setSent(false); setCode(""); }}>다시 입력</button>
          </form>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <div className="notice" style={{ margin: 0, fontSize: 16 }}>
              <b>{id}</b>(으)로 로그인 메일을 보냈습니다.
              <ol style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                <li>메일함에서 <b>Supabase Auth</b>가 보낸 메일을 엽니다. (안 보이면 스팸함)</li>
                <li>메일 안의 <b>Sign in</b> 글자를 누릅니다.</li>
                <li>이 사이트로 돌아오면서 로그인이 끝납니다.</li>
              </ol>
              <p style={{ margin: "8px 0 0", fontSize: 14 }}>지금 이 브라우저에서 메일을 열어 눌러 주세요. 폰에서 요청했다면 폰에서 누르세요.</p>
            </div>
            <button type="button" className="btn line full" disabled={busy} onClick={(e) => send(e as unknown as React.FormEvent)}>메일 다시 보내기</button>
            <button type="button" className="btn line full" onClick={() => { setSent(false); setCode(""); }}>이메일 주소 바꾸기</button>
            <details>
              <summary className="meta" style={{ cursor: "pointer" }}>메일에 숫자 인증번호가 있다면</summary>
              <form onSubmit={verify} style={{ display: "grid", gap: 8, marginTop: 8 }}>
                <input id="otp" className="in" required inputMode="numeric" autoComplete="one-time-code" placeholder="인증번호 6자리" value={code} onChange={(e) => setCode(e.target.value)} />
                <button className="btn line full" disabled={busy}>인증번호로 로그인</button>
              </form>
            </details>
          </div>
        )
      )}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
