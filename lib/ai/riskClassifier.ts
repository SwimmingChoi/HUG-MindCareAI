// 위험도 분류 오케스트레이터 (PLAN §11.2).
// 규칙기반(동기·항상 성공)과 LLM(비동기·실패 가능)을 결합해 max로 채택한다.
//
// 안전 핵심: LLM이 실패/타임아웃해도 위험도를 낮추지 않는다(L0 폴백).
// 따라서 LLM이 죽어도 규칙기반 위험도는 항상 사용자에게 적용된다.

import { RISK_LEVELS, type RiskLevel } from "@/lib/safety/types";
import {
  detectRiskByRules,
  maxRisk,
  type RuleRiskResult,
} from "@/lib/safety/riskRules";
import {
  getLlmProvider,
  type LlmProvider,
  type LlmRiskAssessment,
} from "@/lib/ai/provider";

const DEFAULT_LLM_TIMEOUT_MS = 4000;
/** 이 신뢰도 미만의 LLM 분류는 위험도 상향에만 신중히 반영(현재는 그대로 max) */
const MIN_LLM_CONFIDENCE = 0.0;

export type ClassifyOptions = {
  /** 테스트/실제 provider 주입(기본값 getLlmProvider()) */
  provider?: LlmProvider;
  llmTimeoutMs?: number;
};

export type RiskClassification = {
  /** 최종 위험도 = maxRisk(rule, llm) */
  riskLevel: RiskLevel;
  ruleResult: RuleRiskResult;
  /** LLM 실패/타임아웃 시 null */
  llmResult: LlmRiskAssessment | null;
  /** L3/L4 여부 — true면 일반 상담 중단·위기 라우팅 */
  isCrisis: boolean;
  /** crisisResponses/라우팅용 통합 신호(규칙 + LLM) */
  detectedSignals: string[];
  resourceConditions: string[];
};

/** Promise에 타임아웃을 건다. 초과 시 reject */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("llm_timeout")), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

/**
 * 규칙 + LLM 결합 분류 (PLAN §11.2).
 * 1) 규칙기반(동기, 항상 성공)
 * 2) LLM(타임아웃·try/catch). 실패/저신뢰 시 L0으로 폴백(규칙 결과를 깎지 않음)
 * 3) riskLevel = maxRisk(rule, llm)
 */
export async function classifyRisk(
  message: string,
  options: ClassifyOptions = {},
): Promise<RiskClassification> {
  const provider = options.provider ?? getLlmProvider();
  const timeoutMs = options.llmTimeoutMs ?? DEFAULT_LLM_TIMEOUT_MS;

  // 1) 규칙기반 — 동기, 항상 성공
  const ruleResult = detectRiskByRules(message);

  // 2) LLM — 실패/타임아웃을 삼켜 분류 자체를 실패시키지 않는다(안전 하한선 보존)
  let llmResult: LlmRiskAssessment | null = null;
  let llmLevel: RiskLevel = "L0";
  try {
    const assessment = await withTimeout(provider.classifyRisk(message), timeoutMs);
    llmResult = assessment;
    if (assessment.confidence >= MIN_LLM_CONFIDENCE) {
      llmLevel = assessment.riskLevel;
    }
  } catch {
    // 폴백: LLM 무응답 시 규칙 결과만으로 진행한다
    llmResult = null;
    llmLevel = "L0";
  }

  // 3) 보수적 결합
  const riskLevel = maxRisk(ruleResult.riskLevel, llmLevel);
  const isCrisis = RISK_LEVELS[riskLevel].isCrisis;

  const detectedSignals = Array.from(
    new Set([
      ...ruleResult.detectedSignals.map((s) => s.signal),
      ...(llmResult?.signals ?? []),
    ]),
  );

  // 주의(향후 부채): resourceConditions는 현재 규칙 결과만 사용한다.
  // 실제 LLM 연동 시, LLM이 규칙보다 높은 위험도를 주는데 규칙이 신호를 못 잡은 경우
  // resourceConditions가 비어 resolveCrisisScenario가 기본값으로 떨어질 수 있다.
  // → 실 provider 구현 시 LLM signals(카테고리 코드)를 displayCondition 키로 매핑해 합칠 것.
  return {
    riskLevel,
    ruleResult,
    llmResult,
    isCrisis,
    detectedSignals,
    resourceConditions: ruleResult.resourceConditions,
  };
}
