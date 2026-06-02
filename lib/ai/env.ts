// LLM 관련 환경변수 검증 (보안: 시크릿은 코드에 하드코딩하지 않고 env로만 주입).
// 앱 시작/최초 호출 시 zod로 검증하고, open provider에 필요한 값이 없으면 명확히 실패한다.

import { z } from "zod";

const EnvSchema = z.object({
  // mock(기본) | open(자체호스팅 Ollama/vLLM 또는 OpenAI-호환 호스팅)
  LLM_PROVIDER: z.enum(["mock", "open"]).default("mock"),
  // 예: http://localhost:11434/v1 (Ollama), http://localhost:8000/v1 (vLLM)
  // ⚠️ 외부(공인 IP) 엔드포인트로 설정하면 사용자 PII가 제3자로 전송된다.
  //    openLlmProvider가 외부 엔드포인트 감지 시 전송 전 자동 마스킹하지만, 자체호스팅을 권장한다.
  OPEN_LLM_BASE_URL: z.string().url().optional(),
  // OpenAI-호환 키. Ollama 등 키가 불필요한 경우 더미값을 사용한다.
  OPEN_LLM_API_KEY: z.string().min(1).default("not-needed"),
  // 예: qwen2.5:7b
  OPEN_LLM_MODEL: z.string().min(1).optional(),
  // 분류 호출 타임아웃(ms)
  OPEN_LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
});

export type LlmEnv = z.infer<typeof EnvSchema>;

/**
 * LLM 환경변수를 검증해 반환한다. open provider면 baseURL/model 필수.
 * 검증 실패 시 throw(안전한 실패) — 호출부(getLlmProvider)에서 처리한다.
 */
export function loadLlmEnv(): LlmEnv {
  const env = EnvSchema.parse({
    LLM_PROVIDER: process.env.LLM_PROVIDER,
    OPEN_LLM_BASE_URL: process.env.OPEN_LLM_BASE_URL,
    OPEN_LLM_API_KEY: process.env.OPEN_LLM_API_KEY,
    OPEN_LLM_MODEL: process.env.OPEN_LLM_MODEL,
    OPEN_LLM_TIMEOUT_MS: process.env.OPEN_LLM_TIMEOUT_MS,
  });

  if (env.LLM_PROVIDER === "open" && (!env.OPEN_LLM_BASE_URL || !env.OPEN_LLM_MODEL)) {
    throw new Error(
      "LLM_PROVIDER=open이면 OPEN_LLM_BASE_URL과 OPEN_LLM_MODEL 환경변수가 필요합니다.",
    );
  }

  return env;
}
