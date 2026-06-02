// 규칙기반 결정론적 위험 검사 (PLAN §5.2, §11.2).
// 부수효과 없음(로깅·저장 금지). LLM이 실패해도 이 결과가 안전 하한선을 보장한다.
//
// "무엇을 잡을지"(키워드)는 riskKeywords.ts, "어떻게 잡을지"(매칭)는 이 파일이 담당한다(SRP).

import type { RiskLevel } from "@/lib/safety/types";
import {
  RISK_KEYWORD_RULES,
  type RiskKeywordRule,
  type RiskSignalCategory,
} from "@/lib/safety/riskKeywords";

/** 위험도 순서. maxRisk 인덱스 비교에 사용한다 */
const RISK_ORDER: readonly RiskLevel[] = ["L0", "L1", "L2", "L3", "L4"];

export type DetectedSignal = {
  signal: string;
  category: RiskSignalCategory;
  /** 매칭된 패턴 문자열(디버깅/감사용, PII 아님) */
  matchedPattern: string;
  /** 이 신호가 기여한 위험도(escalate 반영) */
  level: RiskLevel;
  resourceConditions: string[];
};

export type RuleRiskResult = {
  /** 감지 신호들의 최댓값. 신호가 없으면 "L0" */
  riskLevel: RiskLevel;
  detectedSignals: DetectedSignal[];
  /** 라우팅에 쓸 통합 resourceCondition 집합(중복 제거) */
  resourceConditions: string[];
};

/** 두 위험도 중 더 높은 값을 채택한다(보수적) (PLAN §11.2) */
export function maxRisk(a: RiskLevel, b: RiskLevel): RiskLevel {
  return RISK_ORDER.indexOf(a) >= RISK_ORDER.indexOf(b) ? a : b;
}

/**
 * 입력 정규화. 띄어쓰기/구두점 우회를 일부 완화한다.
 * 과도한 제거는 오탐을 키우므로 공백·일부 구두점·유니코드 정규화만 수행한다.
 */
function normalize(input: string): string {
  return input
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s.,~!?·・]/g, "");
}

/** 단일 규칙을 정규화된 텍스트에 적용해 매칭 결과를 반환(없으면 null) */
function applyRule(rule: RiskKeywordRule, normalized: string): DetectedSignal | null {
  const matched = rule.patterns.find((p) => normalized.includes(normalize(p)));
  if (!matched) return null;

  let level = rule.baseLevel;
  // 구체적 계획/방법/즉시성 등 승급 패턴이 함께 있으면 더 높은 위험도로 올린다
  if (rule.escalatePatterns && rule.escalateLevel) {
    const escalated = rule.escalatePatterns.some((p) => normalized.includes(normalize(p)));
    if (escalated) level = maxRisk(level, rule.escalateLevel);
  }

  return {
    signal: rule.signal,
    category: rule.category,
    matchedPattern: matched,
    level,
    resourceConditions: rule.resourceConditions,
  };
}

/**
 * 규칙기반 위험 검사 (PLAN §5.2). 결정론적·동기·항상 성공.
 * 미탐 회피를 우선하되, §5.2에 없는 일반 소진/자책 표현은 잡지 않아
 * 일반 스트레스(L0/L1)를 과승급하지 않는다.
 */
export function detectRiskByRules(message: string): RuleRiskResult {
  const normalized = normalize(message);

  const detectedSignals: DetectedSignal[] = [];
  for (const rule of RISK_KEYWORD_RULES) {
    const signal = applyRule(rule, normalized);
    if (signal) detectedSignals.push(signal);
  }

  const riskLevel = detectedSignals.reduce<RiskLevel>(
    (acc, s) => maxRisk(acc, s.level),
    "L0",
  );

  // 라우팅용 condition 통합(중복 제거, 등장 순서 유지)
  const resourceConditions = Array.from(
    new Set(detectedSignals.flatMap((s) => s.resourceConditions)),
  );

  return { riskLevel, detectedSignals, resourceConditions };
}
