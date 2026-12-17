"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { useAuth } from "@/lib/useAuth";
import { useUnread } from "@/lib/useUnread";
import { Icon } from "./Icons";

const TABS = [
  ["/", "홈", "home"], ["/map", "지도", "map"], ["/jobs", "목록", "list"],
  ["/applications", "지원내역", "apps"], ["/chat", "채팅", "chat"], ["/post", "구인등록", "post"], ["/mypage", "마이", "me"],
] as const;
const MOBILE = ["/", "/map", "/jobs", "/applications", "/chat", "/mypage"];

export function Header() {
  const path = usePathname();
  const { user } = useAuth();
  const unread = useUnread(user?.id);
  const on = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <>
      <header>
        <div className="top">
          <Link href="/" className="logo">
            <img src="/beenet-symbol-reverse.svg" alt="" width={34} height={34} />
            <span>{BRAND.name}<small>by beenet</small></span>
          </Link>
          <nav>{TABS.map(([h, n]) => <Link key={h} href={h} className={on(h) ? "on" : ""}>{n}</Link>)}</nav>
          {user && <Link href="/notifications" className="bell" aria-label={`알림 ${unread}개`}><Icon name="bell" />{unread > 0 && <b>{unread > 99 ? "99+" : unread}</b>}</Link>}
          {user ? <Link href="/mypage" className="login" style={{ marginLeft: 8 }}>마이</Link>
                : <Link href="/login" className="login" style={{ marginLeft: "auto" }}>로그인</Link>}
        </div>
      </header>
      <div className="tabbar">
        {TABS.filter((t) => MOBILE.includes(t[0])).map(([h, n, i]) => (
          <Link key={h} href={h} className={on(h) ? "on" : ""}><Icon name={i} />{n}</Link>
        ))}
      </div>
    </>
  );
}
