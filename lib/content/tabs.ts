// 하단 탭 정의 (PLAN §7.1). 라우트와 라벨의 단일 출처.

export type TabItem = {
  href: string;
  label: string;
  /** 간단한 이모지 아이콘 (Phase 1 정적 UI용) */
  icon: string;
};

export const TABS: TabItem[] = [
  { href: "/", label: "홈", icon: "🏠" },
  { href: "/incident", label: "사건 후 회복", icon: "🌿" },
  { href: "/cbt", label: "CBT 기록", icon: "📝" },
  { href: "/scripts", label: "스크립트", icon: "💬" },
  { href: "/resources", label: "상담기관", icon: "🆘" },
  { href: "/records", label: "내 기록", icon: "📊" },
];
