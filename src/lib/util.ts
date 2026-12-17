export const CATS: Record<string, string> = {
  건설: "#d9480f", 물류: "#1c7ed6", 이사: "#7048e8", 음식점: "#e8590c",
  행사: "#c2255c", 청소: "#0c8599", 농업: "#2b8a3e", 기타: "#495057",
};
export const TAGS = ["초보가능", "당일지급", "식사제공", "교통비", "장비 지급", "셔틀 운행", "체력필요"];
export const STATUS_LABEL: Record<string, string> = {
  applied: "지원완료", confirmed: "채용확정", rejected: "불합격", done: "근무완료", cancelled: "지원취소",
};
// 위치 권한이 없을 때 기본 위치 (서울시청)
export const DEFAULT_POS = { lat: 37.5665, lng: 126.978 };

export const won = (n: number) => n.toLocaleString("ko-KR") + "원";

export function localDate(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dayDiff(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(y, m - 1, d).getTime();
  const n = new Date(); n.setHours(0, 0, 0, 0);
  return Math.round((t - n.getTime()) / 86400000);
}

export function fmtDate(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const diff = dayDiff(ymd);
  const pre = diff === 0 ? "오늘 " : diff === 1 ? "내일 " : "";
  return `${pre}${m}/${d}(${"일월화수목금토"[dt.getDay()]})`;
}

export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const dailyPay = (j: { pay: number; pay_type: string }) => (j.pay_type === "시급" ? j.pay * 8 : j.pay);
