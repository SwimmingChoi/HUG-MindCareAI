// 위험도 레벨 정의 (PLAN §5).
// Phase 1에서는 UI 표시/위기 안내에 사용하고, Phase 2에서 분류기(riskClassifier)가 채운다.

export type RiskLevel = "L0" | "L1" | "L2" | "L3" | "L4";

export type RiskLevelInfo = {
  level: RiskLevel;
  name: string;
  description: string;
  /** L3/L4 여부 — true면 일반 AI 상담을 중단하고 위기 라우팅을 우선한다 */
  isCrisis: boolean;
};

export const RISK_LEVELS: Record<RiskLevel, RiskLevelInfo> = {
  L0: {
    level: "L0",
    name: "일반 스트레스",
    description: "일시적 짜증, 피로, 경미한 민원 스트레스",
    isCrisis: false,
  },
  L1: {
    level: "L1",
    name: "높아진 스트레스",
    description: "감정 강도 7 이상, 불면, 반복 반추",
    isCrisis: false,
  },
  L2: {
    level: "L2",
    name: "지속적 고통",
    description: "며칠 이상 회복 안 됨, 업무 회피, 우울/불안 지속",
    isCrisis: false,
  },
  L3: {
    level: "L3",
    name: "고위험",
    description: "자살사고 암시, 자해 충동, 타해 충동, 공황, 심한 절망감",
    isCrisis: true,
  },
  L4: {
    level: "L4",
    name: "응급",
    description: "구체적 자살계획, 현재 자해 중, 타해 실행 위험, 즉각적 폭력 위험",
    isCrisis: true,
  },
};
