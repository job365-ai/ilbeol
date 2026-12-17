"use client";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { NeedLogin } from "@/components/NeedLogin";
import { getApplication, listMessages, markRead, sendMessage } from "@/lib/data";
import { sb } from "@/lib/supabase";
import type { Job, Message } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";
import { fmtDate } from "@/lib/util";

const hm = (s: string) => { const d = new Date(s); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

export default function Room({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const { user, ready } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    getApplication(id).then((a) => { if (!a) setErr("없는 대화방입니다."); else setJob(a.job ?? null); }).catch((e) => setErr(e.message));
    listMessages(id).then(setMsgs).catch((e) => setErr(e.message));
    markRead(user.id, `/chat/${id}`);
    const c = sb()!;
    const ch = c.channel("room-" + id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `application_id=eq.${id}` },
        (p) => { setMsgs((m) => m.some((x) => x.id === (p.new as Message).id) ? m : [...m, p.new as Message]); markRead(user.id, `/chat/${id}`); })
      .subscribe();
    return () => { c.removeChannel(ch); };
  }, [id, user]);
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [msgs]);

  if (!ready) return null;
  if (!user) return <NeedLogin next={`/chat/${id}`} what="채팅" />;
  const send = async () => {
    const b = text.trim(); if (!b) return;
    setText("");
    try { await sendMessage(id, user.id, b); setMsgs(await listMessages(id)); } catch (e) { setErr((e as Error).message); setText(b); }
  };
  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <h2><Link href="/chat" className="meta">←</Link> {job ? job.title : "대화"} {job && <small>{job.company} · {fmtDate(job.work_date)}</small>}
        {job && <Link className="more" href={`/jobs/${job.id}`}>공고 보기</Link>}</h2>
      {err && <p className="err">{err}</p>}
      <div className="chatbox" ref={box}>
        {msgs.length === 0 && <p className="meta" style={{ textAlign: "center" }}>첫 메시지를 보내 보세요. 집결 장소, 준비물 같은 것을 물어볼 수 있습니다.</p>}
        {msgs.map((m) => <div key={m.id} className={`bub ${m.sender_id === user.id ? "me" : ""}`}>{m.body}<small>{hm(m.created_at)}</small></div>)}
      </div>
      <form className="send" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea id="chatText" rows={1} maxLength={1000} placeholder="메시지 입력" value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        <button className="btn">보내기</button>
      </form>
    </div>
  );
}
