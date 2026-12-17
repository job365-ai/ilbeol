"use client";
import { configError, hasSupabase, sb } from "@/lib/supabase";
export function DemoNotice() {
  sb();
  if (configError) return <div className="notice">설정 오류: {configError}</div>;
  if (hasSupabase) return null;
  return <div className="notice">지금은 예시 공고로 보이는 미리보기입니다. Supabase를 연결하면 실제 공고 등록과 지원이 됩니다.</div>;
}
