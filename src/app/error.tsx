"use client";
export default function Err({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="panel" style={{ maxWidth: 520, margin: "28px auto 0" }}>
      <h2>화면을 불러오지 못했습니다</h2>
      <p className="err">오류 내용: {error.message || "알 수 없음"}{error.digest ? ` (${error.digest})` : ""}</p>
      <button className="btn" onClick={reset}>다시 시도</button>
    </div>
  );
}
