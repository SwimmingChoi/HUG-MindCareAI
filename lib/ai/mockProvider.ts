// 스텁 provider. 항상 안전 하한값(L0 / confidence 0)을 반환한다.
//
// 왜 L0 고정인가: classifier가 max(rule, llm)으로 결합하므로 llm="L0"은 규칙 결과를
// 절대 낮추지 않는다. 결정론적이고 순환 의존이 없으며, LLM 미연동을 정직하게 표현한다.

import type { LlmProvider, LlmRiskAssessment } from "@/lib/ai/types";

export class MockLlmProvider implements LlmProvider {
  async classifyRisk(_message: string): Promise<LlmRiskAssessment> {
    return { riskLevel: "L0", signals: [], confidence: 0, model: "mock-stub" };
  }
}
