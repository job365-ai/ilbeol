"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getProfile } from "@/lib/data";
import { useAuth } from "@/lib/useAuth";

// 로그인했지만 회원가입(기본정보·역할·약관)을 마치지 않았으면 가입 화면으로 보냄
export function OnboardGate() {
  const { user } = useAuth();
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (!user || path.startsWith("/register") || path.startsWith("/auth") || path.startsWith("/terms")) return;
    getProfile(user.id).then((p) => { if (!p.onboarded_at) router.replace(`/register?next=${encodeURIComponent(path)}`); }).catch(() => {});
  }, [user, path, router]);
  return null;
}
