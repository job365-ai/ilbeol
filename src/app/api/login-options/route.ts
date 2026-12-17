import { NextResponse } from "next/server";
import { naverConfig } from "@/lib/server";
// 네이버 로그인이 설정되었는지만 알려 줌 (값은 보내지 않음)
export async function GET() {
  return NextResponse.json({ naver: Boolean(naverConfig()) });
}
