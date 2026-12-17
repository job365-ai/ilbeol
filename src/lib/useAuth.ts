"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { sb } from "./supabase";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const c = sb();
    if (!c) { setReady(true); return; }
    c.auth.getUser().then(({ data }) => { setUser(data.user); setReady(true); });
    const { data } = c.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, ready };
}
