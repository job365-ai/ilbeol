"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NeedLogin } from "@/components/NeedLogin";
import { type Room, myRooms } from "@/lib/data";
import { useAuth } from "@/lib/useAuth";
import { STATUS_LABEL } from "@/lib/util";

export default function Chats() {
  const { user, ready } = useAuth();
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { if (user) myRooms(user.id).then(setRooms).catch((e) => setErr(e.message)); }, [user]);
  if (!ready) return null;
  if (!user) return <NeedLogin next="/chat" what="채팅" />;
  return (
    <>
      <h2>채팅 <small>지원한 공고와 내 공고의 지원자</small></h2>
      {err && <p className="err">{err}</p>}
      {rooms === null ? <div className="empty">불러오는 중…</div>
        : rooms.length === 0 ? <div className="empty">아직 대화가 없습니다. 공고에 지원하거나 공고를 올리면 상대와 대화할 수 있습니다.</div>
        : <div style={{ display: "grid", gap: 8 }}>{rooms.map((r) => (
          <Link key={r.id} href={`/chat/${r.id}`} className="room">
            <span className="av">{r.other.slice(0, 1)}</span>
            <div style={{ flex: 1 }}>
              <div className="row"><b>{r.other}</b><span className="meta">{r.role === "owner" ? "지원자" : "구인자"}</span><span className={`st ${r.status}`} style={{ marginLeft: "auto" }}>{STATUS_LABEL[r.status]}</span></div>
              <div className="meta">{r.job?.title}</div>
              <div style={{ fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.last?.body ?? "대화를 시작해 보세요"}</div>
            </div>
          </Link>))}</div>}
    </>
  );
}
