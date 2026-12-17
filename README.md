# 일벌 (ilbeol)

내 주변 단기·일용직 일자리 직거래 서비스. 비넷(BeeNet) 패밀리 서비스입니다.

- 구직자: 내 위치 기준 공고 보기(지도·목록), 검색·필터, 바로 지원, 지원 상태 확인
- 구인자: 공고 등록, 지원자 확인, 채용확정·거절·근무완료, 모집 마감
- 채용확정된 사람에게만 구인자 연락처가 보입니다.
- 지원 한 건마다 구인자와 지원자의 1:1 채팅 (실시간)
- 알림: 새 지원, 채용확정·거절·근무완료, 계약서 서명, 지급 기록, 새 메시지
- 전자 일용 근로계약서: 채용확정 때 공고 내용으로 고정, 양쪽 전자서명, 인쇄·PDF 저장
- 근무·정산 내역: 구인자가 지급을 기록하면 근로자 마이페이지에 합계가 보임

기술: Next.js 16 (App Router) · Supabase (Postgres, 로그인, 보안 규칙) · Leaflet + OpenStreetMap 지도 · Vercel 배포

서비스 이름과 문구는 `src/lib/brand.ts` 한 곳에서 바꿉니다.

## 1. Supabase 준비 (약 5분)

1. https://supabase.com 에서 새 프로젝트를 만듭니다(지역: Northeast Asia (Seoul)).
2. 왼쪽 메뉴 **SQL Editor** 에 `supabase/schema.sql` 전체를 붙여넣고 **Run**.
   이어서 `supabase/002_chat_notify_contract.sql` 도 같은 방법으로 **Run** (채팅·알림·근로계약서·정산).
3. **Authentication > Sign In / Providers > Email** 이 켜져 있는지 확인합니다.
   기본 메일의 Sign in 링크로 로그인됩니다(`/auth/callback`). 메일 템플릿은 바꾸지 않아도 됩니다.
4. **Project Settings > API** 에서 `Project URL` 과 `anon public` 키를 복사합니다.

## 2. Vercel 배포

1. https://vercel.com/new 에서 이 GitHub 저장소를 Import.
2. Environment Variables 에 넣기
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon public 키
3. Deploy. 배포 주소를 Supabase **Authentication > URL Configuration** 에 넣습니다.
   - Site URL: `https://배포주소`
   - Redirect URLs: `https://배포주소/**` 추가

환경변수 없이 배포하면 예시 공고만 보이는 미리보기로 열립니다.

## 휴대폰 인증으로 바꾸기

Supabase **Authentication > Providers > Phone** 에 SMS 업체(Twilio 등)를 연결한 뒤
Vercel 환경변수에 `NEXT_PUBLIC_AUTH_METHOD=phone` 을 넣고 다시 배포합니다.

## 내 PC에서 실행

```bash
cp .env.example .env.local   # 값 채우기
npm install
npm run dev
```

## 다음 단계 후보

- 비넷 연계: 채용확정·근무완료 내역을 비넷 급여관리(일용근로 급여·근로내용확인신고)로 보내기
- 카카오 지도·주소 검색(카카오 개발자 앱 키 필요), 휴대폰 문자 인증(문자 업체 필요)
- 앱 푸시·문자 알림, 결제대행을 통한 실제 임금 지급

## 카카오 · 네이버 · 구글 로그인

로그인 화면에는 설정을 마친 것만 단추로 나옵니다.

- **카카오 / 구글**: Supabase **Authentication → Sign In / Providers** 에서 켜고 Client ID·Secret 을 넣습니다.
  각 개발자 콘솔의 Redirect URI 에는 Supabase 화면에 보이는 Callback URL
  (`https://<프로젝트>.supabase.co/auth/v1/callback`)을 넣습니다.
  카카오는 비즈 앱이 아니면 이메일 동의를 받을 수 없으니 Supabase 의 **Allow users without an email** 을 켭니다.
- **네이버**: Supabase 가 직접 지원하지 않아 이 앱 서버가 연결합니다.
  네이버 개발자센터 애플리케이션의 Callback URL = `https://배포주소/auth/naver/callback`, 제공 정보에 이메일·이름 체크.
  Vercel 환경변수(서버 전용, 이름 앞에 NEXT_PUBLIC_ 붙이지 않음):
  `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`
  그리고 `supabase/002_chat_notify_contract.sql` 을 다시 한 번 실행합니다(oauth_links 표).
