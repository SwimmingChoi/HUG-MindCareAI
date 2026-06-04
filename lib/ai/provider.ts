// LLM provider 팩토리 (PLAN §16.1).
// 환경변수(LLM_PROVIDER)로 mock/open을 선택한다.
// 타입·mock은 하위 모듈에서 가져와 re-export 한다(riskClassifier import 경로 유지).

import type { LlmProvider } from "@/lib/ai/types";
import { MockLlmProvider } from "@/lib/ai/mockProvider";
import { OpenLlmProvider } from "@/lib/ai/openLlmProvider";
import { OpenAiProvider } from "@/lib/ai/openaiProvider";
import { loadLlmEnv } from "@/lib/ai/env";

export type { LlmProvider, LlmRiskAssessment } from "@/lib/ai/types";
export { MockLlmProvider } from "@/lib/ai/mockProvider";
export { OpenLlmProvider } from "@/lib/ai/openLlmProvider";
export { OpenAiProvider } from "@/lib/ai/openaiProvider";

// provider는 앱 수명주기로 1회만 생성한다(OpenAI client 재생성 방지).
let cached: LlmProvider | null = null;

/**
 * 환경 기반 provider 선택.
 * - LLM_PROVIDER=open: 자체호스팅/호스팅 오픈 LLM(OpenLlmProvider)
 * - 그 외(기본): MockLlmProvider(항상 L0)
 * env 검증 실패 시 안전하게 Mock으로 폴백한다(분류 자체를 막지 않음).
 */
export function getLlmProvider(): LlmProvider {
  if (cached) return cached;

  try {
    const env = loadLlmEnv();
    if (env.LLM_PROVIDER === "openai") {
      cached = new OpenAiProvider({
        apiKey: env.OPENAI_API_KEY!,
        model: env.OPENAI_MODEL,
        timeoutMs: env.OPENAI_TIMEOUT_MS,
      });
    } else if (env.LLM_PROVIDER === "open") {
      cached = new OpenLlmProvider({
        baseURL: env.OPEN_LLM_BASE_URL!,
        apiKey: env.OPEN_LLM_API_KEY,
        model: env.OPEN_LLM_MODEL!,
        timeoutMs: env.OPEN_LLM_TIMEOUT_MS,
      });
    } else {
      cached = new MockLlmProvider();
    }
  } catch {
    // env 설정 오류 시에도 규칙기반 안전망은 유지되어야 하므로 Mock으로 폴백
    cached = new MockLlmProvider();
  }

  return cached;
}

/** 테스트/런타임 재구성용 캐시 초기화 */
export function resetLlmProvider(): void {
  cached = null;
}
