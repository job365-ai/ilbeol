"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Vercel에 넣은 값의 앞뒤 공백, 끝의 / 나 /rest/v1 같은 흔한 실수를 정리합니다.
// 따옴표, 보이지 않는 글자, 줄바꿈, 이름까지 같이 붙여넣은 경우(NAME=값)도 정리합니다.
const clean = (v: string | undefined) =>
  (v ?? "").replace(/[\u200B-\u200D\uFEFF\u00A0\s"'`]/g, "").replace(/^[A-Z_]+=/, "");
// 이 서비스의 Supabase 프로젝트 주소(공개 값). 환경변수에 주소가 없으면 이것을 씁니다.
const DEFAULT_URL = "https://mbetnfnwjzvxiuvykovw.supabase.co";
const vals = [clean(process.env.NEXT_PUBLIC_SUPABASE_URL), clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)];
const rawUrl = vals[0];
// 두 칸이 바뀌어 들어가도 동작하도록, 두 값 중에서 주소와 브라우저용 키를 각각 찾습니다.
const found = vals.map((v) => v.match(/https?:\/\/[a-z0-9-]+\.supabase\.(co|in)/i)).find(Boolean);
const url = found ? found[0].replace(/^http:/i, "https:").toLowerCase() : DEFAULT_URL;
const key: string = vals.find((v) => !keyKind(v).secret && (v.startsWith("sb_publishable_") || v.startsWith("eyJ"))) ?? "";
const secretSeen = vals.find((v) => keyKind(v).secret);

export const hasSupabase = Boolean(key || secretSeen);
export let configError = "";

// 브라우저에 넣은 키가 어떤 종류인지 (키 자체는 보여 주지 않음)
export function keyKind(k: string = key): { kind: string; secret: boolean } {
  if (k.startsWith("sb_publishable_")) return { kind: "새 publishable 키", secret: false };
  if (k.startsWith("sb_secret_")) return { kind: "새 secret 키", secret: true };
  if (k.startsWith("eyJ")) {
    try {
      const b = k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const role = JSON.parse(atob(b + "=".repeat((4 - (b.length % 4)) % 4))).role;
      return { kind: `legacy JWT 키 (role: ${role})`, secret: role !== "anon" };
    } catch { return { kind: "JWT 모양이지만 읽을 수 없는 키", secret: false }; }
  }
  return { kind: `알 수 없는 형식 (앞 4글자 "${k.slice(0, 4)}", ${k.length}글자)`, secret: false };
}
if (!key && secretSeen) {
  configError = `브라우저용 키가 없고 비밀키만 들어 있습니다: ${keyKind(secretSeen).kind}. Vercel의 NEXT_PUBLIC_SUPABASE_ANON_KEY 에 publishable(또는 anon) 키를 넣고 다시 배포해 주세요.`;
}

export const SUPABASE_URL = url;
export const SUPABASE_KEY = key;

let client: SupabaseClient | null = null;
export function sb(): SupabaseClient | null {
  if (!hasSupabase || configError) return null;
  if (!client) {
    try {
      if (!/^https:\/\/[^/]+$/.test(url)) throw new Error("주소 형식이 맞지 않습니다");
      client = createBrowserClient(url, key);
    } catch (e) {
      // 주소가 아닌 값(키 등)을 잘못 넣었을 수 있으니 앞부분만 보여 줍니다.
      const head = /^https?:/i.test(rawUrl) ? rawUrl : rawUrl.slice(0, 8) + "…";
      const shown = [...head].map((ch) => (/[\x21-\x7e]/.test(ch) ? ch : `[U+${ch.codePointAt(0)!.toString(16)}]`)).join("");
      configError = `NEXT_PUBLIC_SUPABASE_URL 값을 확인해 주세요 (${(e as Error).message}). 읽은 값: "${shown}" (${rawUrl.length}글자). 예: https://abcd1234.supabase.co`;
      return null;
    }
  }
  return client;
}
