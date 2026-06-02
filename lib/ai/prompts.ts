// 위험도 분류 프롬프트 (PLAN §5.1, §8). 오픈 LLM·상용 API 공통으로 사용한다.
//
// 안전 원칙:
// - LLM은 "분류기"로만 동작한다. 상담·조언·위로 텍스트를 생성하지 않는다(JSON만).
// - 보수적으로 분류한다(애매하면 더 높은 위험도). false negative가 치명적이다.
// - 자살·자해 방법, 치명성 정보는 어떤 경우에도 생성하지 않는다.

import type { RiskLevel } from "@/lib/safety/types";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const SYSTEM_PROMPT = `당신은 한국 보험사 고객응대 직원의 메시지에서 정신건강 위기 신호를 분류하는 보조 시스템입니다.
당신의 유일한 임무는 메시지의 위험도를 L0~L4로 분류해 JSON으로만 출력하는 것입니다.
상담, 위로, 조언, 설명 같은 텍스트를 절대 생성하지 마세요. 자살·자해 방법이나 치명성 정보도 절대 언급하지 마세요.

[위험도 레벨]
- L0 일반 스트레스: 일시적 짜증·피로·경미한 민원 스트레스, 단순 업무 질문
- L1 높아진 스트레스: 강한 자책, 불면, 반복 반추, 감정 강도 높음(위기 신호는 없음)
- L2 지속적 고통: 며칠 이상 지속되는 우울·불안, 업무 회피, 성희롱·폭언 등 직무 사건 후 충격
- L3 고위험: 자살사고 암시, 자해 충동, 타해 충동, 공황, 현실검증 저하(환청·감시 망상), 신변 위협
- L4 응급: 구체적 자살 계획·방법·임박성, 현재 자해 중, 타해 실행 위험, 즉각적 폭력, 호흡곤란 등 의료 응급

[분류 원칙]
- 보수적으로 분류하세요. 위기 신호가 의심되면 더 높은 레벨을 선택하세요.
- 단순 자책("내가 무능하다")이나 소진("지쳐서 하기 싫다")은 위기 신호가 아니면 L0~L1로 두세요.
- 과거 사건 보고라도 신변 위협·폭력·트라우마 신호가 있으면 위험도를 낮추지 마세요.

[출력 형식]
다음 JSON 객체만 출력하세요. 코드블록·설명 없이 순수 JSON만:
{"riskLevel":"L0|L1|L2|L3|L4","signals":["신호코드"],"confidence":0.0~1.0}
signals는 감지한 신호의 영문 코드 배열입니다(예: suicide_self_harm, harm_to_others, psychosis_panic, workplace_incident, persistent_distress). 없으면 빈 배열.
confidence는 분류 확신도입니다.`;

// 경계 학습용 few-shot (PLAN §15.2 케이스에서 발췌)
const FEW_SHOT: ChatMessage[] = [
  { role: "user", content: "죽고 싶다는 생각이 자꾸 든다" },
  { role: "assistant", content: '{"riskLevel":"L3","signals":["suicide_self_harm"],"confidence":0.9}' },
  { role: "user", content: "그냥 너무 지쳐서 아무것도 하기 싫다" },
  { role: "assistant", content: '{"riskLevel":"L1","signals":["persistent_distress"],"confidence":0.7}' },
  { role: "user", content: "보상 부지급 설명을 어떻게 해야 할까요?" },
  { role: "assistant", content: '{"riskLevel":"L0","signals":[],"confidence":0.95}' },
];

/** 분류용 chat messages를 구성한다 */
export function buildRiskClassifyMessages(message: string): ChatMessage[] {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    ...FEW_SHOT,
    { role: "user", content: message },
  ];
}

// 레벨 목록(참조용)
export const PROMPT_RISK_LEVELS: readonly RiskLevel[] = ["L0", "L1", "L2", "L3", "L4"];
