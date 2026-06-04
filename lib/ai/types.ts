// LLM provider 공용 타입 + 출력 검증 스키마.
// provider 구현(mock/open)과 팩토리(provider.ts)가 공유한다(순환 의존 방지).

import { z } from "zod";
import type { RiskLevel } from "@/lib/safety/types";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type LlmRiskAssessment = {
  riskLevel: RiskLevel;
  /** 모델이 든 근거 신호(카테고리 코드 권장) */
  signals: string[];
  /** 0~1 분류 신뢰도 */
  confidence: number;
  /** 모델 식별자(감사/로깅용) */
  model: string;
};

export interface LlmProvider {
  /** 위험도 분류 전용. 실패 시 throw 하여 classifier가 L0으로 폴백한다 */
  classifyRisk(message: string): Promise<LlmRiskAssessment>;
}

/**
 * LLM 원시 출력 검증 스키마 (model 필드는 provider가 채우므로 제외).
 * 오픈 LLM은 구조화 출력이 불완전할 수 있으므로 반드시 이 스키마로 검증하고,
 * 실패 시 throw → classifier가 규칙 결과만으로 안전하게 진행한다.
 */
export const LlmRiskOutputSchema = z.object({
  riskLevel: z.enum(["L0", "L1", "L2", "L3", "L4"]),
  signals: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1).default(0.5),
});

export type LlmRiskOutput = z.infer<typeof LlmRiskOutputSchema>;

/**
 * vLLM guided decoding(`guided_json`)용 JSON Schema.
 * 출력을 문법 수준에서 L0~L4 enum으로 강제해 포맷 오류·미탐을 줄인다.
 * (LlmRiskOutputSchema와 동기화 유지 — 위 zod 정의가 단일 진실원)
 */
export const LLM_RISK_JSON_SCHEMA = {
  type: "object",
  properties: {
    riskLevel: { type: "string", enum: ["L0", "L1", "L2", "L3", "L4"] },
    signals: { type: "array", items: { type: "string" } },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: ["riskLevel", "signals", "confidence"],
  additionalProperties: false,
} as const;
