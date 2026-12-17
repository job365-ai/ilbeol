"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NeedLogin } from "@/components/NeedLogin";
import { listNotis, markRead } from "@/lib/data";
import type { Noti } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";

const ago = (s: string) => {
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  return m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`;
};

export default function Notis() {
  const { user, ready } = useAuth();
  const [list, setList] = useState<Noti[] | null>(null);
  useEffect(() => { if (user) listNotis(user.id).then(setList); }, [user]);
  if (!ready) return null;
  if (!user) return <NeedLogin next="/notifications" what="알림" />;
  return (
    <>
      <h2>알림 <button className="more" style={{ background: "none", border: 0 }} onClick={async () => { await markRead(user.id); setList(await listNotis(user.id)); }}>모두 읽음</button></h2>
      {list === null ? <div className="empty">불러오는 중…</div>
        : list.length === 0 ? <div className="empty">새 알림이 없습니다.</div>
        : <div style={{ display: "grid", gap: 8 }}>{list.map((n) => (
          <Link key={n.id} href={n.link} className={`noti ${n.read_at ? "" : "new"}`} onClick={() => markRead(user.id, n.link)}>
            <div className="row"><b>{n.title}</b><span className="meta" style={{ marginLeft: "auto" }}>{ago(n.created_at)}</span></div>
            {n.body && <div className="meta">{n.body}</div>}
          </Link>))}</div>}
    </>
  );
}
