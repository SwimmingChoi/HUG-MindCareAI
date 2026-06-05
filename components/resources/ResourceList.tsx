"use client";

import { useMemo, useState } from "react";
import type { ReferralResource, ResourceCategory, ResourceFilter } from "@/lib/resources/types";

type FilterOption = { key: ResourceFilter | "all"; label: string };

const FILTERS: FilterOption[] = [
  { key: "all", label: "전체" },
  { key: "emergency_now", label: "지금 위험해요" },
  { key: "ongoing_distress", label: "우울/불안이 계속돼요" },
  { key: "customer_abuse", label: "고객 폭언/협박" },
  { key: "professional_counseling", label: "전문 상담" },
  { key: "sme", label: "중소기업/협력사" },
  { key: "find_local", label: "내 주변 기관" },
];

// 필터 → 카테고리 매핑은 resourceRouter와 동일 기준 (PLAN §7.4). 클라이언트 표시용 사본.
const FILTER_CATEGORIES: Record<ResourceFilter, ReferralResource["category"][]> = {
  emergency_now: ["emergency", "mental_health"],
  ongoing_distress: ["mental_health", "voucher"],
  customer_abuse: ["worker_health"],
  professional_counseling: ["voucher", "mental_health"],
  sme: ["eap"],
  find_local: ["mental_health", "local"],
};

// 긴급도 우선순위 — emergency를 항상 앞에 표시
const CATEGORY_ORDER: Record<ResourceCategory, number> = {
  emergency: 0,
  mental_health: 1,
  worker_health: 2,
  voucher: 3,
  eap: 4,
  local: 5,
};

export default function ResourceList({ resources }: { resources: ReferralResource[] }) {
  const [active, setActive] = useState<ResourceFilter | "all">("all");

  const filtered = useMemo(() => {
    const base = active === "all"
      ? resources
      : resources.filter((r) => (FILTER_CATEGORIES[active] ?? []).includes(r.category));
    // emergency 카테고리를 앞으로, 나머지는 원래 순서 유지
    return [...base].sort(
      (a, b) => (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99),
    );
  }, [active, resources]);

  return (
    <div className="space-y-4">
      {/* 모바일은 가로 스크롤, 데스크탑은 줄바꿈 */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setActive(f.key)}
            className={`h-8 shrink-0 rounded-full px-3 text-sm transition ${
              active === f.key
                ? "bg-calm-600 font-semibold text-white"
                : "border border-calm-200 bg-white text-calm-600 hover:bg-calm-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 데스크탑 2열 그리드 — stretch(기본)로 같은 행 카드 높이 통일 */}
      <ul className="grid gap-3 md:grid-cols-2">
        {filtered.map((r) => {
          const isEmergency = r.category === "emergency";
          const btnClass = isEmergency
            ? "bg-crisis-600 hover:bg-crisis-700"
            : "bg-calm-600 hover:bg-calm-700";
          return (
            <li
              key={r.id}
              className={`rounded-2xl border p-4 shadow-sm ${
                isEmergency ? "border-crisis-100 bg-crisis-50" : "border-calm-200 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`font-semibold ${isEmergency ? "text-crisis-700" : "text-calm-800"}`}>
                    {r.name}
                  </p>
                  <p className="mt-0.5 text-sm text-calm-600">{r.description}</p>
                </div>
                {r.phone ? (
                  <a
                    href={`tel:${r.phone}`}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold text-white ${btnClass}`}
                  >
                    {r.phone}
                  </a>
                ) : (
                  r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold text-white ${btnClass}`}
                    >
                      바로가기
                    </a>
                  )
                )}
              </div>
              <p className="mt-2 text-[11px] text-calm-400">검증일 {r.lastVerifiedAt}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
