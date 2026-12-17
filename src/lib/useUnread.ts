"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { unreadCount } from "./data";
import { sb } from "./supabase";

// 읽지 않은 알림 수 (새 알림이 오면 바로 늘어남)
export function useUnread(userId?: string) {
  const [n, setN] = useState(0);
  const path = usePathname();
  useEffect(() => { if (userId) unreadCount(userId).then(setN); else setN(0); }, [userId, path]);
  useEffect(() => {
    const c = sb(); if (!c || !userId) return;
    const ch = c.channel("noti-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        () => unreadCount(userId).then(setN))
      .subscribe();
    return () => { c.removeChannel(ch); };
  }, [userId]);
  return n;
}
