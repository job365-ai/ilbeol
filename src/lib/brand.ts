// 서비스 이름과 문구는 여기 한 곳에서만 바꿉니다.
export const BRAND = {
  name: "일벌",
  mark: "벌", // 로고 칸에 들어가는 한 글자
  tagline: "내 주변 단기·일용직 일자리 직거래",
  family: "비넷(BeeNet)",
  // 로그인 방식: "email"(기본, 바로 사용 가능) 또는 "phone"(Supabase에 SMS 업체 연결 필요)
  authMethod: (process.env.NEXT_PUBLIC_AUTH_METHOD === "phone" ? "phone" : "email") as "email" | "phone",
};
