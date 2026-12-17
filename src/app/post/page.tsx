"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { NeedLogin } from "@/components/NeedLogin";
import { createJob } from "@/lib/data";
import { useAuth } from "@/lib/useAuth";
import { usePos } from "@/lib/usePos";
import { CATS, TAGS, fmtDate, localDate } from "@/lib/util";

export default function PostPage() {
  const { user, ready } = useAuth();
  const { pos, status } = usePos();
  const router = useRouter();
  const [f, setF] = useState({ title: "", company: "", category: "물류", pay_type: "일급", pay: "", work_date: localDate(0), time_text: "09:00~18:00", break_text: "12:00~13:00 (1시간)", pay_method: "근무 당일 계좌이체", need: "2", address: "", contact: "", description: "", urgent: false });
  const [tags, setTags] = useState<string[]>([]);
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { if (status === "ok" && !loc) setLoc({ lat: pos.lat, lng: pos.lng }); }, [status, pos, loc]);

  if (!ready) return null;
  if (!user) return <NeedLogin next="/post" what="구인 공고 등록" />;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    const p = loc ?? { lat: pos.lat, lng: pos.lng };
    setBusy(true);
    try {
      const id = await createJob({
        title: f.title.trim(), company: f.company.trim(), category: f.category, pay: Number(f.pay), pay_type: f.pay_type as "일급" | "시급",
        work_date: f.work_date, time_text: f.time_text.trim(), break_text: f.break_text.trim(), pay_method: f.pay_method.trim(), need: Number(f.need), address: f.address.trim(), contact: f.contact.trim(),
        description: f.description.trim(), urgent: f.urgent, tags, lat: p.lat, lng: p.lng,
      }, user.id);
      router.push(`/jobs/${id}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };

  return (
    <>
      <h2>구인 공고 올리기</h2>
      <form className="panel form" onSubmit={submit}>
        <label className="w">공고 제목<input id="title" required maxLength={60} placeholder="예: 물류센터 상하차 야간" value={f.title} onChange={set("title")} /></label>
        <label>업체명<input id="company" required maxLength={40} value={f.company} onChange={set("company")} /></label>
        <label>업종<select id="category" value={f.category} onChange={set("category")}>{Object.keys(CATS).map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>급여 형태<select id="pay_type" value={f.pay_type} onChange={set("pay_type")}><option>일급</option><option>시급</option></select></label>
        <label>금액(원)<input id="pay" required type="number" inputMode="numeric" min={1} step={10} placeholder={f.pay_type === "시급" ? "12000" : "150000"} value={f.pay} onChange={set("pay")} /></label>
        <label>근무일<input id="work_date" required type="date" min={localDate(0)} value={f.work_date} onChange={set("work_date")} /><span className="meta">{f.work_date && fmtDate(f.work_date)}</span></label>
        <label>근무시간<input id="time_text" required value={f.time_text} onChange={set("time_text")} /></label>
        <label>휴게시간<input id="break_text" maxLength={40} value={f.break_text} onChange={set("break_text")} /></label>
        <label>임금 지급 방법<input id="pay_method" maxLength={40} value={f.pay_method} onChange={set("pay_method")} /></label>
        <label>모집 인원<input id="need" required type="number" min={1} max={500} value={f.need} onChange={set("need")} /></label>
        <label>채용확정자에게 보일 연락처<input id="contact" maxLength={40} placeholder="010-0000-0000" value={f.contact} onChange={set("contact")} /></label>
        <label className="w">근무지 주소<input id="address" required maxLength={80} placeholder="마포구 공덕동 123" value={f.address} onChange={set("address")} />
          <span className="meta">
            지도 위치: {loc ? "현재 위치로 지정됨" : status === "wait" ? "위치 확인 중…" : "위치 권한이 없어 서울시청으로 지정됩니다"}
            {" · "}현장에서 등록하면 정확합니다.
          </span>
        </label>
        <div className="w ck"><span style={{ width: "100%", fontSize: 14, fontWeight: 500 }}>근무 조건</span>
          {TAGS.map((t) => <label key={t}><input type="checkbox" checked={tags.includes(t)} onChange={(e) => setTags(e.target.checked ? [...tags, t] : tags.filter((x) => x !== t))} />{t}</label>)}
          <label><input type="checkbox" checked={f.urgent} onChange={(e) => setF({ ...f, urgent: e.target.checked })} />급구로 표시</label>
        </div>
        <label className="w">상세 내용<textarea id="description" rows={5} maxLength={2000} placeholder="업무 내용, 준비물, 집결 장소" value={f.description} onChange={set("description")} /></label>
        <div className="w"><button className="btn full" disabled={busy}>{busy ? "등록 중…" : "공고 등록"}</button>{err && <p className="err">{err}</p>}</div>
      </form>
    </>
  );
}
