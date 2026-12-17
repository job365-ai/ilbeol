"use client";
import Link from "next/link";
import { hasSupabase } from "@/lib/supabase";
export function NeedLogin({ next, what }: { next: string; what: string }) {
  if (!hasSupabase) return <div className="notice" style={{ marginTop: 20 }}>Supabase를 연결하면 {what} 기능을 쓸 수 있습니다.</div>;
  return <div className="empty" style={{ marginTop: 20 }}>{what}은(는) 로그인 후 이용할 수 있습니다.<br /><br /><Link className="btn" href={`/login?next=${next}`}>로그인</Link></div>;
}
