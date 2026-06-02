"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TABS } from "@/lib/content/tabs";

/**
 * 좌측 사이드바 네비게이션 (데스크탑 전용, PLAN §7.1).
 * 모바일에서는 숨기고 BottomTabBar를 사용한다(md 미만 hidden).
 * 탭 정의는 BottomTabBar와 동일하게 lib/content/tabs.ts 단일 출처를 사용한다.
 */
export default function SideNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="주요 메뉴"
      className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-calm-200 bg-white md:flex"
    >
      <div className="border-b border-calm-100 px-5 py-5">
        <span className="text-lg font-bold text-calm-700">
          HUG <span className="text-xs font-normal text-calm-400">회복 코치</span>
        </span>
      </div>

      <ul className="flex-1 space-y-1 px-3 py-4">
        {TABS.map((tab) => {
          const active =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-calm-100 font-semibold text-calm-700"
                    : "text-calm-500 hover:bg-calm-50 hover:text-calm-600"
                }`}
              >
                <span className="text-lg leading-none">{tab.icon}</span>
                <span>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="border-t border-calm-100 px-5 py-4 text-[11px] leading-relaxed text-calm-400">
        이 서비스는 의료 서비스가 아니며 진단·치료를 제공하지 않습니다.
      </p>
    </nav>
  );
}
