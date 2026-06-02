import type { Metadata, Viewport } from "next";
import "./globals.css";
import BottomTabBar from "@/components/layout/BottomTabBar";
import SideNav from "@/components/layout/SideNav";
import EmergencyButton from "@/components/safety/EmergencyButton";
import { getCrisisHotlines } from "@/lib/resources/resourceRouter";

export const metadata: Metadata = {
  title: "HUG · 감정노동 회복 코치",
  description:
    "보험사 고객응대 직군을 위한 감정노동 회복 코치. 진단·치료가 아닌 비의료적 정신건강 지원 도구입니다.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // maximumScale 제한은 접근성(확대)을 막으므로 두지 않는다.
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // 위기 핫라인은 서버에서 resources.json으로부터 읽어 전달한다 (하드코딩 금지).
  const hotlines = getCrisisHotlines();

  return (
    <html lang="ko">
      <body>
        {/* 데스크탑: 좌측 사이드바 + 넓은 콘텐츠 / 모바일: 풀폭 + 하단 탭바 */}
        <div className="flex min-h-dvh bg-calm-50">
          <SideNav />

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-40 flex items-center justify-between border-b border-calm-200 bg-white/95 px-4 py-3 backdrop-blur md:px-8">
              {/* 모바일에서는 헤더에 로고(사이드바가 숨겨지므로), 데스크탑에서는 서비스 설명 */}
              <span className="text-base font-bold text-calm-700 md:hidden">
                HUG <span className="text-xs font-normal text-calm-400">회복 코치</span>
              </span>
              <span className="hidden text-sm text-calm-400 md:block">
                보험사 고객응대 직군을 위한 비의료적 정신건강 지원 도구
              </span>
              <EmergencyButton hotlines={hotlines} compact />
            </header>

            <main className="flex-1 px-4 py-5 md:px-8 md:py-8">
              <div className="mx-auto w-full max-w-4xl">{children}</div>
            </main>

            <BottomTabBar />
          </div>
        </div>
      </body>
    </html>
  );
}
