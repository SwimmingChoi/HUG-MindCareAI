// 상담 모듈 라우터 (PLAN §11.3).
// 위험도 분류 결과 + 메시지 의도로 어떤 코칭 모듈을 쓸지 결정한다.
// 추가 LLM 호출 없이 규칙기반으로 빠르게 선택한다(분류기가 이미 신호를 가지고 있으므로).

import type { RiskClassification } from "@/lib/ai/riskClassifier";

export type CounselingModule =
  | "debriefing"    // 사건 후 5분 디브리핑 (기본)
  | "cbt"           // CBT 사고 정리 (자책·인지왜곡)
  | "stabilization" // 신체 안정화 루틴 (공황·호흡)
  | "script"        // 문제고객 대응 스크립트
  | "report"        // 관리자 보고 문장 작성
  | "referral"      // 상담기관 안내 (L2 지속 고통)
  | "crisis";       // 위기 라우팅 (L3/L4, 상담 중단)

export type ModuleRouteResult = {
  module: CounselingModule;
};

/** 정규화 (moduleRouter 내부용) */
function norm(s: string): string {
  return s.replace(/\s+/g, "").toLowerCase();
}

/**
 * 위험도 분류 결과 + 메시지를 보고 코칭 모듈을 선택한다 (PLAN §11.3).
 *
 * 우선순위:
 * 1. L3/L4 → crisis (무조건)
 * 2. 신체 각성 신호 → stabilization
 * 3. L2 + 지속 고통·트라우마 → referral
 * 4. 스크립트 요청 → script
 * 5. 보고 요청 → report
 * 6. 자책·인지왜곡 → cbt
 * 7. 직장 사건·기본 → debriefing
 */
export function selectModule(
  message: string,
  classification: RiskClassification,
): ModuleRouteResult {
  const { riskLevel, ruleResult } = classification;
  const categories = ruleResult.detectedSignals.map((s) => s.category);
  const n = norm(message);

  // 1) L3/L4: 상담 중단, 위기 라우팅
  if (riskLevel === "L3" || riskLevel === "L4") return { module: "crisis" };

  // 2) 신체 각성 신호 (공황·호흡곤란) → 안정화 우선
  if (
    categories.includes("psychosis_panic") ||
    /숨이|호흡|심장이|손이떨|어지럽|과호흡/.test(n)
  ) {
    return { module: "stabilization" };
  }

  // 3) L2 + 지속 고통·직장 트라우마 → 상담기관 안내
  if (
    riskLevel === "L2" &&
    (categories.includes("persistent_distress") ||
      categories.includes("workplace_incident"))
  ) {
    return { module: "referral" };
  }

  // 4) 스크립트·대응 요청
  if (/어떻게말|뭐라고|말해야|스크립트|대응방법|뭐라말/.test(n)) {
    return { module: "script" };
  }

  // 5) 보고·상사 관련
  if (/보고|상사|관리자|보고서|신고해야/.test(n)) {
    return { module: "report" };
  }

  // 6) 자책·인지왜곡 → CBT
  if (
    /내잘못|무능|실수한|자책|내가문제|내탓|못한것같|내가나쁜/.test(n)
  ) {
    return { module: "cbt" };
  }

  // 7) 기본: 사건 후 디브리핑
  return { module: "debriefing" };
}
