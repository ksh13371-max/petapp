"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const navItems = [
  { href: "/owner", label: "대시보드", icon: "grid" },
  { href: "/owner/businesses", label: "업체 관리", icon: "store" },
  { href: "/owner/banners", label: "배너 광고", icon: "banner" },
];

function Icon({ name }: { name: string }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2 } as const;
  if (name === "grid")
    return (
      <svg {...common}>
        <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.8" />
        <rect x="13" y="3.5" width="7.5" height="7.5" rx="1.8" />
        <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.8" />
        <rect x="13" y="13" width="7.5" height="7.5" rx="1.8" />
      </svg>
    );
  if (name === "banner")
    return (
      <svg {...common}>
        <rect x="3" y="6" width="18" height="12" rx="2.2" />
        <path d="m3.5 16 5-4.5 3.5 3 3-2.5 5.5 4.5" strokeLinejoin="round" />
        <circle cx="15.5" cy="9.5" r="1.3" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M4 10 5.5 4h13L20 10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 10v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9" strokeLinecap="round" />
      <path d="M4 10a2.2 2.2 0 0 0 4.4 0 2.2 2.2 0 0 0 4.4 0 2.2 2.2 0 0 0 4.4 0 2.2 2.2 0 0 0 4.4 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function OwnerSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/owner/logout", { method: "POST" });
    router.push("/owner/login");
    router.refresh();
  }

  return (
    <>
    {/* 모바일: 상단 바 */}
    <header className="md:hidden sticky top-0 z-30 h-14 flex items-center gap-2 px-4 bg-ink-900 text-white">
      <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#16151c">
          <circle cx="5.5" cy="9" r="2.3" />
          <circle cx="10.5" cy="5.5" r="2.3" />
          <circle cx="15.5" cy="5.5" r="2.3" />
          <circle cx="19" cy="10.5" r="2.1" />
          <path d="M12 11.2c-3 0-6.2 2.3-6.2 5.3 0 1.9 1.6 3.3 3.6 3.3 1.1 0 1.8-.4 2.6-.4s1.5.4 2.6.4c2 0 3.6-1.4 3.6-3.3 0-3-3.2-5.3-6.2-5.3z" />
        </svg>
      </div>
      <span className="font-extrabold text-[14px] flex-1">최고관리자</span>
      <button onClick={logout} className="text-[12px] font-bold text-white/50 whitespace-nowrap px-2 py-1.5">
        로그아웃
      </button>
    </header>

    {/* 모바일: 하단 탭 */}
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-ink-900 border-t border-white/10 grid grid-cols-3 pb-[env(safe-area-inset-bottom)]">
      {navItems.map((item) => {
        const active = item.href === "/owner" ? pathname === "/owner" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-1 h-16 text-[11px] font-bold ${
              active ? "text-white" : "text-white/40"
            }`}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>

    <aside className="hidden md:flex w-60 shrink-0 border-r border-white/10 min-h-dvh flex-col bg-ink-900 text-white">
      <div className="h-16 flex items-center gap-2 px-5 border-b border-white/10">
        <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#16151c">
            <circle cx="5.5" cy="9" r="2.3" />
            <circle cx="10.5" cy="5.5" r="2.3" />
            <circle cx="15.5" cy="5.5" r="2.3" />
            <circle cx="19" cy="10.5" r="2.1" />
            <path d="M12 11.2c-3 0-6.2 2.3-6.2 5.3 0 1.9 1.6 3.3 3.6 3.3 1.1 0 1.8-.4 2.6-.4s1.5.4 2.6.4c2 0 3.6-1.4 3.6-3.3 0-3-3.2-5.3-6.2-5.3z" />
          </svg>
        </div>
        <span className="font-extrabold text-[15px]">최고관리자</span>
      </div>

      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        {navItems.map((item) => {
          const active = item.href === "/owner" ? pathname === "/owner" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-bold transition ${
                active ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/5"
              }`}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button onClick={logout} className="w-full text-left px-3.5 py-2.5 rounded-xl text-[13px] font-bold text-white/40 hover:bg-white/5 transition">
          로그아웃
        </button>
      </div>
    </aside>
    </>
  );
}
