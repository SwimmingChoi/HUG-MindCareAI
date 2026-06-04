// 상담 모듈 라우터 (PLAN §11.3).
// 위험도 분류 결과 + 메시지 의도로 어떤 코칭 모듈을 쓸지 결정한다.
// 추가 LLM 호출 없이 규칙기반으로 빠르게 선택한다.

import type { RiskClassification } from "@/lib/ai/riskClassifier";

export type CounselingModule =
  | "debriefing"    // 사건 후 5분 디브리핑 (기록지 제출 포함)
  | "cbt"           // CBT 사고 정리 (자책·인지왜곡 또는 CBT 기록지 제출)
  | "stabilization" // 신체 안정화 루틴 (공황·호흡)
  | "script"        // 문제고객 대응 스크립트
  | "report"        // 관리자 보고 문장 작성
  | "referral"      // 상담기관 안내 (L2 지속 고통)
  | "counseling"    // 일반 심리상담 (경청·공감 중심)
  | "crisis";       // 위기 라우팅 (L3/L4, 상담 중단)

export type ModuleRouteResult = {
  module: CounselingModule;
  /** incident/cbt 폼에서 전달된 구조화 데이터인지 여부 */
  isFormSubmission: boolean;
};

function norm(s: string): string {
  return s.replace(/\s+/g, "").toLowerCase();
}

/** incident 기록지 제출 형식인지 감지 ("상황: / 고객 행동: / 감정:" 포함) */
function isIncidentFormSubmission(message: string): boolean {
  return /상황:/.test(message) && /감정:/.test(message);
}

/** CBT 기록지 제출 형식인지 감지 */
function isCbtFormSubmission(message: string): boolean {
  return message.includes("CBT 사고기록지") || message.includes("균형 잡힌 생각을 찾는");
}

/**
 * 위험도 분류 결과 + 메시지를 보고 코칭 모듈을 선택한다 (PLAN §11.3).
 *
 * 우선순위:
 * 1. L3/L4 → crisis
 * 2. 기록지 제출 → debriefing / cbt (내용 기반 실제 상담)
 * 3. 신체 각성 → stabilization
 * 4. L2 + 지속 고통 → referral
 * 5. 스크립트 요청 → script
 * 6. 보고 요청 → report
 * 7. 자책·인지왜곡 → cbt
 * 8. 감정 토로·일반 대화 → counseling
 * 9. 직장 사건·기본 → debriefing
 */
export function selectModule(
  message: string,
  classification: RiskClassification,
  historyLength: number = 0,
): ModuleRouteResult {
  const { riskLevel, ruleResult } = classification;
  const categories = ruleResult.detectedSignals.map((s) => s.category);
  const n = norm(message);

  // 1) 위기
  if (riskLevel === "L3" || riskLevel === "L4") {
    return { module: "crisis", isFormSubmission: false };
  }

  // 2) 폼 제출 — 실제 내용을 담아 AI 상담으로 연결
  if (isIncidentFormSubmission(message)) {
    return { module: "debriefing", isFormSubmission: true };
  }
  if (isCbtFormSubmission(message)) {
    return { module: "cbt", isFormSubmission: true };
  }

  // 3) 신체 각성
  if (categories.includes("psychosis_panic") || /숨이|호흡|심장이|손이떨|어지럽|과호흡/.test(n)) {
    return { module: "stabilization", isFormSubmission: false };
  }

  // 4) L2 + 지속 고통
  if (
    riskLevel === "L2" &&
    (categories.includes("persistent_distress") || categories.includes("workplace_incident"))
  ) {
    return { module: "referral", isFormSubmission: false };
  }

  // 5) 스크립트 요청
  if (/어떻게말|뭐라고|말해야|스크립트|대응방법|뭐라말/.test(n)) {
    return { module: "script", isFormSubmission: false };
  }

  // 6) 보고 요청
  if (/보고|상사|관리자|보고서|신고해야/.test(n)) {
    return { module: "report", isFormSubmission: false };
  }

  // 7) 자책·인지왜곡
  if (/내잘못|무능|실수한|자책|내가문제|내탓|못한것같|내가나쁜/.test(n)) {
    return { module: "cbt", isFormSubmission: false };
  }

  // 8) 감정 토로·일반 대화 — 도구 안내보다 경청을 먼저.
  // 대화 중(history 있음)이면 짧은 답변도 counseling으로 유지한다.
  const hasEmotionKeyword = /힘들|지쳤|화나|억울|속상|무기력|모르겠|어떡|싫어|답답|무섭|떨려|우울|불안/.test(n);
  const isEmotionalSharing = (message.length > 30 && hasEmotionKeyword) ||
    (historyLength > 0 && hasEmotionKeyword);
  if (isEmotionalSharing) {
    return { module: "counseling", isFormSubmission: false };
  }

  // 9) 기본: 사건 후 디브리핑
  return { module: "debriefing", isFormSubmission: false };
}
