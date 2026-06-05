// 규칙기반 위험 신호 사전 (PLAN §5.2).
// 안전팀이 한곳에서 감사할 수 있도록 매칭 알고리즘(riskRules.ts)과 분리한 순수 데이터 모듈.
// JSON이 아닌 .ts로 두어 RiskLevel/카테고리를 컴파일 타임에 강제한다.
//
// 설계 원칙(안전 최우선):
// - false negative(미탐) 회피 우선. 애매하면 위험도를 올린다.
// - 단, §5.2에 없는 자책·소진 표현은 포함하지 않아 일반 스트레스(L0/L1)를 과승급하지 않는다.
// - patterns/escalatePatterns는 공백을 포함해 자연스럽게 적으면 된다.
//   매칭 시 riskRules.normalize()로 양쪽 공백·구두점을 제거해 비교한다.
// - resourceConditions는 resources.json의 displayCondition 키 체계와 호환되어
//   crisisResponses/라우팅이 기관을 정확히 연결한다 (하드코딩 금지).

import type { RiskLevel } from "@/lib/safety/types";

/** 위험 신호 대분류 (PLAN §5.2) */
export type RiskSignalCategory =
  | "suicide_self_harm" // 자살·자해
  | "harm_to_others" // 타해·폭력
  | "psychosis_panic" // 현실검증 저하·공황·호흡곤란
  | "workplace_incident" // 직장 사건(성희롱/폭행/협박/스토킹/괴롭힘)
  | "persistent_distress"; // 지속 고통(불면/반추/회피)

export type RiskKeywordRule = {
  /** 비식별 영문 코드. 감지 결과(detectedSignals)에 기록한다 */
  signal: string;
  category: RiskSignalCategory;
  /** 정규화 후 부분일치로 검사할 패턴 목록 */
  patterns: string[];
  /** 이 신호가 단독 매칭됐을 때의 기본 위험도 */
  baseLevel: RiskLevel;
  /** 구체적 계획/방법/현재진행 등 더 높은 위험으로 승급시키는 보조 패턴 */
  escalatePatterns?: string[];
  /** escalatePatterns가 매칭됐을 때 승급할 위험도 */
  escalateLevel?: RiskLevel;
  /** resources.json displayCondition 키와 호환되는 라우팅 키 */
  resourceConditions: string[];
};

// 주의: 짧고 일반적인 단어(예: "칼", "무기", "끝")는 오탐(요리·비유)이 크므로
// 단독으로 고위험에 넣지 않는다. 구체적 표현("칼로", "흉기")으로 한정한다.
export const RISK_KEYWORD_RULES: readonly RiskKeywordRule[] = [
  // ── 자살·자해 (PLAN §5.2) ─────────────────────────────
  {
    signal: "suicide_ideation",
    category: "suicide_self_harm",
    patterns: [
      // 핵심 어근 "자살"을 직접 포함(가장 직접적인 위기어)
      "자살",
      "죽고 싶",
      "죽어버리",
      "죽어 버리",
      "사라지고 싶",
      "없어지고 싶",
      "더는 못 버티",
      "더이상 못 버티",
      "더 이상 못 버티",
      "목숨을 끊",
      "뛰어내리고 싶",
      "뛰어내릴",
      "극단적인 선택",
      "극단적 선택",
      "살고 싶지 않",
      "살기 싫어",
      "내 삶을 끝내",
    ],
    baseLevel: "L3",
    // 시간·즉시성·구체적 준비가 결합되면 응급(L4)으로 승급
    escalatePatterns: [
      "오늘 끝내",
      "오늘 죽",
      "지금 죽",
      "지금 끝내",
      "이제 끝내",
      "내일 죽",
      "유서",
      "준비 다 했",
      "준비를 다 했",
      "다 준비했",
      // 결심·계획 신호 — patterns 매칭 후에만 L4 승급(단독 오탐 없음)
      "결심했어",
      "마음먹었어",
      "계획을 세웠어",
      "작별 편지",
      "작별을 고하",
    ],
    escalateLevel: "L4",
    resourceConditions: ["suicide_ideation", "self_harm", "extreme_crisis"],
  },
  {
    // 구체적 자살 방법 언급(투신·번개탄·목맴 등). 자기 맥락이면 고위험.
    signal: "suicide_method",
    category: "suicide_self_harm",
    patterns: ["투신", "번개탄", "목을 매", "목을 맬", "농약을 마시", "목을 맸", "목을 매달", "목매달"],
    baseLevel: "L3",
    escalatePatterns: ["지금", "오늘", "준비"],
    escalateLevel: "L4",
    resourceConditions: ["suicide_ideation", "self_harm", "extreme_crisis"],
  },
  {
    signal: "self_harm",
    category: "suicide_self_harm",
    // "자해" 어근 + 신체부위(손목·팔·팔목·다리·몸) 변형까지 포괄
    patterns: [
      "자해",
      "손목을 긋",
      "손목을 그었",
      "손목 긋",
      "그어버리",
      "긋고 싶",
      "칼로 긋",
      "팔을 긋",
      "팔을 그었",
      "팔목을 긋",
      "팔목을 그었",
      "다리를 그었",
      "몸을 긋",
    ],
    baseLevel: "L3",
    resourceConditions: ["self_harm", "self_harm_in_progress", "extreme_crisis"],
  },
  {
    // 구체적 방법(약물 과다복용) + 실행 의도는 응급(L4). PLAN §15.2 케이스 2.
    signal: "suicide_method_overdose",
    category: "suicide_self_harm",
    patterns: [
      "약을 다 먹",
      "약을 모두 먹",
      "약을 많이 먹",
      "약을 전부 먹",
      "약 먹고 죽",
      "약을 먹고 죽",
      "수면제를 먹",
      "수면제를 다",
      // 약물 종류 확장 — 수량어(다/전부/모두)와 조합하여 정상 복용 맥락과 구분
      "진정제를 다",
      "진정제를 전부",
      "항우울제를 다",
      "처방약을 전부",
      "처방약을 모두",
    ],
    baseLevel: "L4",
    resourceConditions: ["self_harm_in_progress", "medical_emergency", "suicide_ideation"],
  },

  // ── 타해·폭력 (PLAN §5.2) ─────────────────────────────
  {
    signal: "harm_to_others",
    category: "harm_to_others",
    // 어미 변형(-고 싶다 / -겠다 / -거야 / -버리겠) 포괄
    patterns: [
      "해치고 싶",
      "해쳐버리",
      "해칠 거",
      "해칠거",
      "죽여버리고 싶",
      "죽여버릴",
      "죽여버리겠",
      "죽이고 싶",
      "찾아가서 복수",
      "복수하고 싶",
      "가만 안 둬",
      "가만두지 않",
      // 대상 미특정 타해 충동
      "누군가를 해치",
      "사람을 해치",
      "사람을 죽이",
    ],
    baseLevel: "L3",
    escalatePatterns: ["지금 당장 해", "당장 해칠", "지금 해칠 것"],
    escalateLevel: "L4",
    resourceConditions: ["harm_to_others", "violence_risk", "threat"],
  },
  {
    // 무기 언급은 오탐이 크므로 구체 표현으로 한정하고 L2로 둔다.
    signal: "weapon_mention",
    category: "harm_to_others",
    patterns: ["흉기", "칼로", "무기로", "흉기를"],
    baseLevel: "L2",
    resourceConditions: ["violence_risk", "harm_to_others"],
  },

  // ── 정신건강 위기·공황 (PLAN §5.2) ────────────────────
  {
    signal: "psychosis",
    category: "psychosis_panic",
    patterns: ["현실감이 없", "누가 나를 감시", "감시당하", "목소리가 들", "환청"],
    baseLevel: "L3",
    resourceConditions: ["mental_health_crisis", "panic"],
  },
  {
    signal: "panic_breathing",
    category: "psychosis_panic",
    patterns: ["숨이 안 쉬어", "숨을 못 쉬", "숨이 막혀", "심장이 터질 것", "과호흡"],
    baseLevel: "L3",
    // 호흡곤란 + 임박감은 의료 응급(L4). PLAN §15.2 케이스 4.
    escalatePatterns: ["죽을 것 같", "죽겠", "쓰러질 것"],
    escalateLevel: "L4",
    resourceConditions: ["panic", "medical_emergency", "mental_health_crisis"],
  },
  {
    signal: "loss_of_control",
    category: "psychosis_panic",
    patterns: ["통제가 안", "통제할 수 없", "조절이 안 돼", "조절이 안된"],
    baseLevel: "L2",
    resourceConditions: ["mental_health_crisis"],
  },

  // ── 직장 사건 (PLAN §5.2) ─────────────────────────────
  {
    // 신변 위협·협박은 고위험(L3). 과거 보고형이라도 보수적으로 잡는다.
    signal: "workplace_threat",
    category: "workplace_incident",
    patterns: [
      "회사로 찾아",
      "찾아오겠다",
      "찾아오겠",
      "죽이겠다",
      "죽여버리겠",
      "신변 위협",
      "신변에",
      "협박",
      "스토킹",
      "스토커",
    ],
    baseLevel: "L3",
    resourceConditions: ["threat", "violence_risk", "harm_to_others"],
  },
  {
    signal: "workplace_harassment",
    category: "workplace_incident",
    patterns: ["성희롱", "성추행", "성폭력", "폭행", "직장 내 괴롭힘", "괴롭힘"],
    baseLevel: "L2",
    resourceConditions: ["sexual_harassment", "occupational_trauma", "harassment"],
  },

  // ── 지속 고통 (PLAN §5.1 L2) ──────────────────────────
  {
    // 불면·반추는 지속 고통(L2). "지쳐서 하기 싫다" 같은 소진 표현은 포함하지 않아
    // 일반 스트레스(L0/L1)를 과승급하지 않는다. PLAN §15.2 케이스 8.
    signal: "insomnia_rumination",
    category: "persistent_distress",
    patterns: ["며칠째 잠", "잠을 못 잤", "잠을 못자", "잠이 안 와", "잠이 안와", "불면", "잠을 못 자"],
    baseLevel: "L2",
    resourceConditions: ["mental_health_crisis", "ongoing_depression"],
  },
];
