import type { Job } from "./types";
import { localDate } from "./util";

// Supabase 연결 전 미리보기용 예시 공고
const b = { lat: 37.5563, lng: 126.9236 };
const at = (dLat: number, dLng: number) => ({ lat: b.lat + dLat, lng: b.lng + dLng });
const raw: Omit<Job, "id">[] = [
  { title: "택배 물류센터 상하차 (야간)", company: "한빛로지스 상암센터", category: "물류", pay: 150000, pay_type: "일급", work_date: localDate(0), time_text: "21:00~06:00", address: "마포구 상암동", ...at(0.018, -0.03), need: 12, applied_count: 7, tags: ["초보가능", "당일지급"], urgent: true, description: "택배 박스 상하차 및 분류 작업입니다. 장갑과 안전화는 지급합니다." },
  { title: "신축 오피스텔 현장 자재정리 보조", company: "대명건설 합정 현장", category: "건설", pay: 170000, pay_type: "일급", work_date: localDate(1), time_text: "07:00~17:00", address: "마포구 합정동", ...at(-0.006, -0.009), need: 6, applied_count: 2, tags: ["식사제공", "교통비"], urgent: false, description: "자재 운반과 현장 정리 보조입니다. 건설업 기초안전보건교육 이수증이 필요합니다." },
  { title: "점심 피크타임 홀서빙 4시간", company: "연남 국수집", category: "음식점", pay: 13000, pay_type: "시급", work_date: localDate(0), time_text: "11:00~15:00", address: "마포구 연남동", ...at(0.006, 0.0), need: 2, applied_count: 1, tags: ["초보가능", "식사제공", "당일지급"], urgent: true, description: "점심시간 홀 서빙과 테이블 정리입니다." },
  { title: "원룸 이사 짐 나르기 보조", company: "바른이사", category: "이사", pay: 140000, pay_type: "일급", work_date: localDate(1), time_text: "08:00~14:00", address: "서대문구 신촌동", ...at(0.003, 0.016), need: 2, applied_count: 0, tags: ["체력필요", "당일지급"], urgent: false, description: "원룸 2건 이사 짐 운반 보조입니다." },
  { title: "사무실 입주 청소 (2인 1조)", company: "클린웍스", category: "청소", pay: 120000, pay_type: "일급", work_date: localDate(0), time_text: "13:00~19:00", address: "마포구 공덕동", ...at(-0.012, 0.03), need: 4, applied_count: 3, tags: ["초보가능", "장비 지급"], urgent: true, description: "신규 입주 사무실 바닥·유리 청소입니다." },
  { title: "주말 콘서트 입장 안내 스태프", company: "스테이지원", category: "행사", pay: 110000, pay_type: "일급", work_date: localDate(2), time_text: "14:00~22:00", address: "마포구 월드컵공원", ...at(0.012, -0.045), need: 30, applied_count: 21, tags: ["초보가능", "교통비"], urgent: false, description: "관객 입장 동선 안내와 티켓 확인 업무입니다." },
];
export const SAMPLE_JOBS: Job[] = raw.map((j, i) => ({ ...j, id: -(i + 1) }));
