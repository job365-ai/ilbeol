"use client";
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ko"><body style={{ fontFamily: "system-ui,sans-serif", padding: 24 }}>
      <h2>화면을 불러오지 못했습니다</h2>
      <p style={{ color: "#666" }}>오류 내용: {error.message || "알 수 없음"}{error.digest ? ` (${error.digest})` : ""}</p>
      <button onClick={reset} style={{ padding: "10px 16px" }}>다시 시도</button>
    </body></html>
  );
}
