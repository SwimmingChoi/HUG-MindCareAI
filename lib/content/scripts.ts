// 문제고객 대응 스크립트 정적 콘텐츠 (PLAN §4-F, §20.4).
// Phase 1에서는 정적 예시를 제공하고, Phase 2에서 LLM 생성/롤플레이로 확장한다.

export type ResponseScript = {
  id: string;
  /** 상황 라벨 */
  scenario: string;
  /** 정중한 경계 문장 예시 */
  script: string;
};

export const RESPONSE_SCRIPTS: ResponseScript[] = [
  {
    id: "shouting",
    scenario: "고객이 고성을 낼 때",
    script:
      "고객님, 불편하신 마음은 이해했습니다. 다만 폭언이 계속되면 정확한 안내를 이어가기 어렵습니다. 절차에 따라 다시 설명드리겠습니다.",
  },
  {
    id: "repeated_blame",
    scenario: "반복적으로 비난할 때",
    script:
      "말씀 듣고 있습니다. 같은 표현이 반복되면 안내가 어려워지니, 차분히 말씀해 주시면 절차를 다시 설명드리겠습니다.",
  },
  {
    id: "personal_attack",
    scenario: "인신공격을 할 때",
    script:
      "고객님의 불만은 확인했습니다. 다만 인신공격성 표현이 반복되면 상담을 잠시 중단하고 관리자에게 연결하겠습니다.",
  },
  {
    id: "claim_dispute",
    scenario: "보상 결과를 받아들이지 않을 때",
    script:
      "보상 결과에 대한 불만을 이해합니다. 결과는 약관과 절차에 따른 것이며, 이의가 있으시면 재심사 절차를 안내드리겠습니다.",
  },
  {
    id: "sexual_harassment",
    scenario: "성희롱성 발언을 할 때",
    script:
      "방금 발언은 부적절하며 상담을 계속하기 어렵습니다. 해당 내용은 기록되며, 상담을 중단하고 관리자에게 연결하겠습니다.",
  },
  {
    id: "threat",
    scenario: "협박성 발언을 할 때",
    script:
      "협박성 표현은 받아들일 수 없습니다. 해당 발언은 기록되며 필요한 경우 관계 기관에 협조를 요청할 수 있습니다. 상담을 중단하겠습니다.",
  },
  {
    id: "escalate",
    scenario: "통화 종료 또는 관리자 연결이 필요할 때",
    script:
      "정확하고 안전한 안내를 위해 담당 관리자에게 연결해 드리겠습니다. 잠시만 기다려 주시기 바랍니다.",
  },
];

// 다음 응대 전 사용하는 리셋 문장 (PLAN §4-E)
export const RESET_PHRASES: string[] = [
  "방금 전 고객의 감정은 내 전체 능력을 말해주지 않는다.",
  "나는 지금 다음 응대를 위해 몸을 안정시키는 중이다.",
  "나는 절차에 따라 설명하고, 폭언은 받아들이지 않아도 된다.",
];
