// 서버 전용 (브라우저로 보내지 않음). 네이버 로그인 연결에만 씁니다.
import "server-only";
import { createClient } from "@supabase/supabase-js";

const DEFAULT_URL = "https://mbetnfnwjzvxiuvykovw.supabase.co";
const clean = (v?: string) => (v ?? "").replace(/[\u200B-\u200D\uFEFF\u00A0\s"'`]/g, "");
const found = [process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY]
  .map((v) => clean(v).match(/https?:\/\/[a-z0-9-]+\.supabase\.(co|in)/i)).find(Boolean);
export const SERVER_SB_URL = found ? found[0].toLowerCase() : DEFAULT_URL;

export const naverConfig = () => {
  const id = clean(process.env.NAVER_CLIENT_ID), secret = clean(process.env.NAVER_CLIENT_SECRET);
  const service = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return id && secret && service ? { id, secret, service } : null;
};

export function adminClient(serviceKey: string) {
  return createClient(SERVER_SB_URL, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
