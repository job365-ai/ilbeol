"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Vercel에 넣은 값의 앞뒤 공백, 끝의 / 나 /rest/v1 같은 흔한 실수를 정리합니다.
const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/(rest\/v1\/?)?$/, "").replace(/\/+$/, "");
const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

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
      configError = `NEXT_PUBLIC_SUPABASE_URL 값을 확인해 주세요 (${(e as Error).message}). 예: https://abcd1234.supabase.co`;
      return null;
    }
  }
  return client;
}
