// 상담기관 리소스 조회/필터 로직.
// 모든 기관 데이터는 resources.json 단일 출처에서 읽는다. 하드코딩 금지.

import resourcesData from "./resources.json";
import type { ReferralResource, ResourceCategory, ResourceFilter } from "./types";

const resources = resourcesData as ReferralResource[];

/** 전체 리소스 반환 */
export function getAllResources(): ReferralResource[] {
  return resources;
}

/** id로 단건 조회 */
export function getResourceById(id: string): ReferralResource | undefined {
  return resources.find((r) => r.id === id);
}

/** 카테고리별 조회 */
export function getResourcesByCategory(category: ResourceCategory): ReferralResource[] {
  return resources.filter((r) => r.category === category);
}

/** 긴급(emergency) 기관만 조회 (109/112/119) */
export function getEmergencyResources(): ReferralResource[] {
  return getResourcesByCategory("emergency");
}

// 위기 안내 버튼/모달에서 즉시 노출하는 핵심 핫라인 (PLAN §5.4, §11.2 순서 반영)
const CRISIS_HOTLINE_IDS = [
  "suicide_prevention_109", // 109
  "mental_health_crisis_1577_0199", // 1577-0199
  "police_112", // 112
  "fire_rescue_119", // 119
];

/**
 * 위기 상황에서 즉시 보여줄 핫라인 목록.
 * L3/L4 위기 라우팅 및 상시 노출 위기 버튼에서 사용한다.
 */
export function getCrisisHotlines(): ReferralResource[] {
  return CRISIS_HOTLINE_IDS.map((id) => getResourceById(id)).filter(
    (r): r is ReferralResource => r !== undefined,
  );
}

/** 노출 조건 키로 조회 (예: "panic", "customer_abuse") */
export function getResourcesByCondition(condition: string): ReferralResource[] {
  return resources.filter((r) => r.displayCondition.includes(condition));
}

// 상담기관 화면 필터 → 표시할 카테고리 매핑 (PLAN §7.4)
const FILTER_TO_CATEGORIES: Record<ResourceFilter, ResourceCategory[]> = {
  emergency_now: ["emergency", "mental_health"],
  ongoing_distress: ["mental_health", "voucher"],
  customer_abuse: ["worker_health"],
  professional_counseling: ["voucher", "mental_health"],
  sme: ["eap"],
  find_local: ["mental_health", "local"],
};

/** 사용자 선택 필터에 해당하는 리소스 반환 */
export function getResourcesByFilter(filter: ResourceFilter): ReferralResource[] {
  const categories = FILTER_TO_CATEGORIES[filter] ?? [];
  return resources.filter((r) => categories.includes(r.category));
}
