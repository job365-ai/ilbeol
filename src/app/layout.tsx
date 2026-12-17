import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Nav";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.tagline}`,
  description: `${BRAND.name}: 중개수수료 없이 내 주변 단기·일용직 일자리를 찾고 바로 지원하세요.`,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1d1a12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <footer>{BRAND.name} · {BRAND.family} 패밀리 서비스</footer>
      </body>
    </html>
  );
}
