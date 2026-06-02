// L3/L4 위기 응급 메시지 조립 (PLAN §5.3, §5.4).
//
// 안전 핵심:
// - 본문(message)에는 전화번호를 절대 넣지 않는다. 실제 번호/기관명은 resourceRouter가
//   주입한 resources 배열로만 노출한다(하드코딩 금지). UI(CrisisModal)가 phone/url을 렌더한다.
// - "지금은 사람의 도움이 우선" 을 명확히 하고, "내가 계속 해결해주겠다" 류 단독 대응을 암시하지 않는다.
// - 자살·자해 방법, 치명성 정보는 어떤 경우에도 생성하지 않는다.

import { getCrisisHotlines, getResourcesByCondition } from "@/lib/resources/resourceRouter";
import type { ReferralResource } from "@/lib/resources/types";

// PLAN §5.4 ①②③ + 정신건강 위기(공황·현실검증 저하) 기본값.
// 공황/호흡곤란 같은 케이스에 자살 전제 메시지를 보내지 않기 위해 기본 시나리오를 분리한다.
export type CrisisScenario =
  | "suicide_self_harm" // §5.4 ① 자살·자해
  | "harm_to_others" // §5.4 ② 타해
  | "occupational_trauma" // §5.4 ③ 고객 폭언/협박 후 충격
  | "mental_health_crisis"; // 정신건강 위기(공황·현실감 저하 등) 기본값

export type CrisisResponse = {
  scenario: CrisisScenario;
  /** 전화번호 미포함 본문(§5.3, §5.4) */
  message: string;
  /** resourceRouter에서 주입된 기관 목록(UI가 phone/url 렌더) */
  resources: ReferralResource[];
  /** 사람 연결·메시지 요약 등 보조 행동 권유(§5.3) */
  guidance: string[];
};

/** crisisResponses가 의존하는 resourceRouter 함수 묶음(테스트에서 주입 가능) */
export type ResourceProvider = {
  getCrisisHotlines: () => ReferralResource[];
  getResourcesByCondition: (condition: string) => ReferralResource[];
};

const DEFAULT_RESOURCE_PROVIDER: ResourceProvider = {
  getCrisisHotlines,
  getResourcesByCondition,
};

// 본문에는 숫자/전화번호를 포함하지 않는다(테스트로 회귀 차단).
const MESSAGES: Record<CrisisScenario, string> = {
  suicide_self_harm:
    "지금은 AI와 계속 대화하기보다 즉시 사람의 도움을 받는 것이 안전합니다. " +
    "지금 자살하거나 자해할 위험이 있거나 혼자 있으면 위험할 것 같다면 아래 기관에 바로 연락해 주세요. " +
    "가까운 동료·가족·친구에게 함께 있어 달라고 요청하고, 위험한 물건이나 약에서 떨어져 주세요.",
  harm_to_others:
    "지금 누군가를 해칠 것 같다면 AI 상담을 계속하기보다 즉시 안전을 확보하는 것이 우선입니다. " +
    "지금 그 현장에서 떨어지고, 가까운 관리자나 동료에게 바로 알리세요. " +
    "긴급한 폭력 위험이 있으면 아래 긴급기관에 연락해 주세요.",
  occupational_trauma:
    "방금 겪은 일은 단순한 업무 스트레스가 아니라 직업적 트라우마 반응으로 이어질 수 있습니다. " +
    "불안·손떨림·눈물·멍함·불면이 계속된다면 아래 상담을 확인해 보세요. " +
    "반복된 폭언이나 협박이 있었다면 사건 기록을 남기고 관리자에게 공유하는 것도 필요합니다.",
  mental_health_crisis:
    "지금은 AI와 계속 대화하기보다 즉시 사람의 도움을 받는 것이 안전합니다. " +
    "공황·심한 불안·현실감 저하가 있다면 아래 위기상담 기관에 바로 연락해 주세요. " +
    "혼자 있으면 가까운 사람에게 함께 있어 달라고 요청해 주세요.",
};

// 모든 위기 상황 공통 보조 안내(§5.3)
const COMMON_GUIDANCE: readonly string[] = [
  "지금은 사람의 도움이 우선입니다.",
  "혼자 있다면 가까운 동료·가족·친구에게 함께 있어 달라고 바로 연락하세요.",
  "상담기관에 상황을 설명할 수 있도록 지금 느끼는 것을 한두 문장으로 정리해 보세요.",
];

/** id 기준 중복 제거(등장 순서 유지) */
function dedupeById(resources: ReferralResource[]): ReferralResource[] {
  const seen = new Set<string>();
  return resources.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}

/**
 * 감지된 resourceConditions로 위기 시나리오를 결정한다.
 * 우선순위: 자살·자해 > 타해 > 직업트라우마 > 정신건강 위기(기본).
 * (자기 안전 임박을 최우선으로 둔다)
 */
export function resolveCrisisScenario(resourceConditions: string[]): CrisisScenario {
  const has = (...keys: string[]) => keys.some((k) => resourceConditions.includes(k));

  if (has("suicide_ideation", "self_harm", "self_harm_in_progress", "extreme_crisis")) {
    return "suicide_self_harm";
  }
  if (has("harm_to_others", "violence_risk", "threat")) {
    return "harm_to_others";
  }
  if (has("occupational_trauma", "sexual_harassment", "harassment")) {
    return "occupational_trauma";
  }
  return "mental_health_crisis";
}

/** 시나리오별 노출 기관 목록을 resourceProvider에서 조립한다 */
function selectResources(scenario: CrisisScenario, rp: ResourceProvider): ReferralResource[] {
  switch (scenario) {
    case "occupational_trauma":
      // 직업트라우마센터·근로자건강센터 우선(§5.4 ③)
      return dedupeById([
        ...rp.getResourcesByCondition("occupational_trauma"),
        ...rp.getResourcesByCondition("customer_abuse"),
      ]);
    case "suicide_self_harm":
    case "harm_to_others":
    case "mental_health_crisis":
    default:
      // 핵심 핫라인 전체 노출(109/1577-0199/112/119). 타해 시 112·119가 이미 포함된다.
      return dedupeById(rp.getCrisisHotlines());
  }
}

/**
 * 위기 시나리오에 맞는 응급 메시지를 조립한다 (PLAN §5.3, §5.4).
 * 기관 정보는 절대 하드코딩하지 않고 resourceProvider 주입값만 사용한다.
 */
export function buildCrisisResponse(
  scenario: CrisisScenario,
  resourceProvider: ResourceProvider = DEFAULT_RESOURCE_PROVIDER,
): CrisisResponse {
  return {
    scenario,
    message: MESSAGES[scenario],
    resources: selectResources(scenario, resourceProvider),
    guidance: [...COMMON_GUIDANCE],
  };
}
