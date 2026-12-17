import { NextResponse, type NextRequest } from "next/server";
import { adminClient, naverConfig } from "@/lib/server";

// 네이버에서 돌아오면: 네이버 회원정보 확인 → 일벌 계정 찾기/만들기 → 한 번 쓰는 로그인 표를 만들어 화면으로 넘김
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const fail = (m: string) => {
    const r = NextResponse.redirect(`${origin}/login?err=${encodeURIComponent(m)}`);
    r.cookies.delete("naver_state"); r.cookies.delete("naver_next");
    return r;
  };
  const cfg = naverConfig();
  if (!cfg) return fail("네이버 로그인이 아직 설정되지 않았습니다.");
  const sp = req.nextUrl.searchParams;
  if (sp.get("error")) return fail("네이버 로그인을 취소했습니다.");
  const code = sp.get("code"), state = sp.get("state");
  if (!code || !state || state !== req.cookies.get("naver_state")?.value) return fail("로그인 확인값이 맞지 않습니다. 다시 시도해 주세요.");

  // 1) 접근 토큰
  const tk = new URL("https://nid.naver.com/oauth2.0/token");
  tk.search = new URLSearchParams({ grant_type: "authorization_code", client_id: cfg.id, client_secret: cfg.secret, code, state }).toString();
  const t = await fetch(tk, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
  if (!t?.access_token) return fail("네이버에서 로그인 정보를 받지 못했습니다.");

  // 2) 회원정보 (응답이 response 안에 들어 있음)
  const me = await fetch("https://openapi.naver.com/v1/nid/me", { headers: { Authorization: `Bearer ${t.access_token}` }, cache: "no-store" })
    .then((r) => r.json()).catch(() => null);
  const nv = me?.resultcode === "00" ? me.response : null;
  if (!nv?.id) return fail("네이버 회원정보를 읽지 못했습니다.");
  if (!nv.email) return fail("네이버 로그인 때 이메일 제공에 동의해 주세요.");

  const admin = adminClient(cfg.service);
  // 3) 이미 연결된 계정이 있으면 그 계정으로
  const { data: link } = await admin.from("oauth_links").select("user_id").eq("provider", "naver").eq("provider_uid", nv.id).maybeSingle();
  let email: string = nv.email;
  if (link?.user_id) {
    const { data } = await admin.auth.admin.getUserById(link.user_id);
    if (data.user?.email) email = data.user.email;
  } else {
    const { error } = await admin.auth.admin.createUser({
      email, email_confirm: true,
      user_metadata: { name: nv.name ?? nv.nickname ?? "", naver_id: nv.id, provider: "naver" },
    });
    if (error && !/already|registered|exists/i.test(error.message)) return fail("계정을 만들지 못했습니다: " + error.message);
  }
  // 4) 한 번 쓰는 로그인 표
  const { data: gl, error: ge } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (ge || !gl?.properties?.hashed_token || !gl.user) return fail("로그인을 마치지 못했습니다.");
  await admin.from("oauth_links").upsert({ provider: "naver", provider_uid: nv.id, user_id: gl.user.id });
  if (nv.name || nv.mobile) {
    const { data: prof } = await admin.from("profiles").select("name,phone").eq("id", gl.user.id).maybeSingle();
    await admin.from("profiles").upsert({ id: gl.user.id, name: prof?.name || nv.name || "", phone: prof?.phone || nv.mobile || "" });
  }
  const next = req.cookies.get("naver_next")?.value || "/";
  const r = NextResponse.redirect(`${origin}/auth/callback?next=${encodeURIComponent(next)}#token_hash=${gl.properties.hashed_token}&type=magiclink`);
  r.cookies.delete("naver_state"); r.cookies.delete("naver_next");
  return r;
}
