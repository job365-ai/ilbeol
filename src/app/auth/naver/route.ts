import { NextResponse, type NextRequest } from "next/server";
import { naverConfig } from "@/lib/server";

// 네이버 로그인 시작: 네이버 로그인 화면으로 보냄
export async function GET(req: NextRequest) {
  const cfg = naverConfig();
  const origin = req.nextUrl.origin;
  if (!cfg) return NextResponse.redirect(`${origin}/login?err=${encodeURIComponent("네이버 로그인이 아직 설정되지 않았습니다.")}`);
  const state = crypto.randomUUID();
  const next = req.nextUrl.searchParams.get("next") || "/";
  const u = new URL("https://nid.naver.com/oauth2.0/authorize");
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", cfg.id);
  u.searchParams.set("redirect_uri", `${origin}/auth/naver/callback`);
  u.searchParams.set("state", state);
  const res = NextResponse.redirect(u.toString());
  const opt = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: 600 };
  res.cookies.set("naver_state", state, opt);
  res.cookies.set("naver_next", next.startsWith("/") && !next.startsWith("//") ? next : "/", opt);
  return res;
}
