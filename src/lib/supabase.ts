"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Vercel에 넣은 값의 앞뒤 공백, 끝의 / 나 /rest/v1 같은 흔한 실수를 정리합니다.
// 따옴표, 보이지 않는 글자, 줄바꿈, 이름까지 같이 붙여넣은 경우(NAME=값)도 정리합니다.
const clean = (v: string | undefined) =>
  (v ?? "").replace(/[\u200B-\u200D\uFEFF\u00A0\s"'`]/g, "").replace(/^[A-Z_]+=/, "");
const rawUrl = clean(process.env.NEXT_PUBLIC_SUPABASE_URL);
const found = rawUrl.match(/https?:\/\/[a-z0-9-]+\.supabase\.(co|in)/i);
const url = found ? found[0].replace(/^http:/i, "https:").toLowerCase() : rawUrl.replace(/\/(rest\/v1\/?)?$/, "").replace(/\/+$/, "");
const key = clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const hasSupabase = Boolean(url && key);
export let configError = "";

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
