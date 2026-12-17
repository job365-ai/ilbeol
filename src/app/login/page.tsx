"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { hasSupabase, sb } from "@/lib/supabase";
import { SocialLogin } from "@/components/SocialLogin";
import Link from "next/link";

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
      <div style={{ textAlign: "center" }}>
        <img src="/beenet-symbol-color.svg" alt="" width={56} height={56} />
        <h1 style={{ fontSize: 26, margin: "8px 0 4px" }}>다시 오신 것을 환영합니다</h1>
        <p className="meta" style={{ marginTop: 0 }}>한 계정으로 구직자와 구인자 서비스를 모두 이용할 수 있습니다.</p>
      </div>
      {!sent && <><p style={{ fontWeight: 700, margin: "14px 0 8px" }}>간편 소셜 로그인</p><SocialLogin next={next} /></>}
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
      {!sent && (
        <div style={{ borderTop: "1px solid var(--line)", marginTop: 18, paddingTop: 14, textAlign: "center" }}>
          <b>처음이신가요?</b>
          <p className="meta" style={{ margin: "4px 0 10px" }}>위 방법으로 본인 확인을 하면 1분이면 가입이 끝납니다.</p>
          <Link className="btn line full" href={`/register?next=${encodeURIComponent(next)}`}>회원가입</Link>
        </div>
      )}
    </div>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
