import type { ReactNode } from "react";

/** 공통 카드 컨테이너 */
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-calm-200 bg-white p-4 shadow-sm ${className}`}>
      {children}
    </section>
  );
}

/** 페이지 제목 + 설명 */
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h1 className="text-xl font-bold text-calm-800">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-calm-500">{subtitle}</p>}
    </div>
  );
}

/** 카드 내부 섹션 소제목 */
export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 text-sm font-semibold text-calm-700">{children}</h2>;
}

/** 선택형 칩 (정적 표시용) */
export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-calm-200 bg-calm-50 px-3 py-1 text-sm text-calm-700">
      {children}
    </span>
  );
}
