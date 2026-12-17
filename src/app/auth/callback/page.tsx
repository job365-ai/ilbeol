"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { sb } from "@/lib/supabase";

// 메일의 로그인 링크를 누르면 여기로 돌아옵니다.
function Callback() {
  const sp = useSearchParams();
  const router = useRouter();
  const [err, setErr] = useState("");
  useEffect(() => {
    const c = sb();
    if (!c) return;
    const next = sp.get("next") || "/";
    const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
    const code = sp.get("code");
    const fail = sp.get("error_description");
    (async () => {
      if (fail) { setErr(fail); return; }
      // 네이버 로그인: 서버가 만든 한 번 쓰는 표(#token_hash)
      const h = new URLSearchParams(location.hash.slice(1));
      const th = h.get("token_hash");
      if (th) {
        history.replaceState(null, "", location.pathname + location.search);
        const r = await c.auth.verifyOtp({ token_hash: th, type: "magiclink" });
        if (r.error) { setErr(r.error.message); return; }
        router.replace(safeNext); return;
      }
      const { data } = await c.auth.getSession();
      if (!data.session && code) {
        const r = await c.auth.exchangeCodeForSession(code);
        if (r.error) {
          const again = await c.auth.getSession(); // 자동 처리로 이미 로그인된 경우
          if (!again.data.session) { setErr(r.error.message); return; }
        }
      }
      router.replace(safeNext);
    })();
  }, [sp, router]);
  if (err) return (
    <div className="panel" style={{ maxWidth: 420, margin: "28px auto 0" }}>
      <p className="err">로그인하지 못했습니다: {err}</p>
      <p className="meta">링크는 한 번만, 그리고 로그인을 요청한 같은 브라우저에서 열어야 합니다.</p>
      <Link className="btn full" href="/login">다시 시도</Link>
    </div>
  );
  return <div className="empty" style={{ marginTop: 28 }}>로그인 중…</div>;
}
export default function Page() { return <Suspense><Callback /></Suspense>; }
