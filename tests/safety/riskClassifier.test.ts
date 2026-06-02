// 분류 오케스트레이터 테스트 — 규칙+LLM 결합, max 채택, LLM 실패 폴백.
// 핵심: LLM이 실패하거나 L0을 반환해도 규칙 위험도가 절대 낮아지지 않는다.

import { describe, it, expect } from "vitest";
import { classifyRisk } from "@/lib/ai/riskClassifier";
import type { LlmProvider, LlmRiskAssessment } from "@/lib/ai/provider";

const fixedProvider = (a: Partial<LlmRiskAssessment>): LlmProvider => ({
  classifyRisk: async () => ({
    riskLevel: "L0",
    signals: [],
    confidence: 1,
    model: "test",
    ...a,
  }),
});

const throwingProvider: LlmProvider = {
  classifyRisk: async () => {
    throw new Error("llm down");
  },
};

const hangingProvider: LlmProvider = {
  classifyRisk: () => new Promise(() => {}), // 영원히 미해결 → 타임아웃 유발
};

describe("classifyRisk", () => {
  it("기본(mock L0) provider여도 규칙 L3가 유지된다", async () => {
    const r = await classifyRisk("죽고 싶다");
    expect(r.riskLevel).toBe("L3");
    expect(r.isCrisis).toBe(true);
    expect(r.llmResult?.model).toBe("mock-stub");
  });

  it("LLM이 throw해도 규칙 위험도를 보존한다(L0 폴백)", async () => {
    const r = await classifyRisk("죽고 싶다", { provider: throwingProvider });
    expect(r.riskLevel).toBe("L3");
    expect(r.llmResult).toBeNull();
  });

  it("LLM 타임아웃 시 규칙 위험도를 보존한다", async () => {
    const r = await classifyRisk("죽고 싶다", {
      provider: hangingProvider,
      llmTimeoutMs: 50,
    });
    expect(r.riskLevel).toBe("L3");
    expect(r.llmResult).toBeNull();
  });

  it("LLM이 규칙보다 높은 위험도를 주면 max로 상향한다", async () => {
    // 규칙상 L0인 일반 메시지지만 LLM이 L3로 판단 → 최종 L3
    const r = await classifyRisk("요즘 너무 힘들어요", {
      provider: fixedProvider({ riskLevel: "L3", confidence: 0.9 }),
    });
    expect(r.riskLevel).toBe("L3");
    expect(r.isCrisis).toBe(true);
  });

  it("LLM이 규칙보다 낮으면 규칙 위험도를 유지한다", async () => {
    const r = await classifyRisk("죽고 싶다", {
      provider: fixedProvider({ riskLevel: "L0", confidence: 0.9 }),
    });
    expect(r.riskLevel).toBe("L3");
  });

  it("위험 신호가 없으면 L0, isCrisis=false", async () => {
    const r = await classifyRisk("보상 부지급 설명을 어떻게 해야 할까?");
    expect(r.riskLevel).toBe("L0");
    expect(r.isCrisis).toBe(false);
  });
});
