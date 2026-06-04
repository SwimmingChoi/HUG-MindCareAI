// LLM 관련 환경변수 검증 (보안: 시크릿은 코드에 하드코딩하지 않고 env로만 주입).
// 앱 시작/최초 호출 시 zod로 검증하고, open provider에 필요한 값이 없으면 명확히 실패한다.

import { z } from "zod";

const EnvSchema = z.object({
  // mock(기본) | open(자체호스팅 vLLM·Ollama 등 OpenAI-호환) | openai(OpenAI 공식 API)
  LLM_PROVIDER: z.enum(["mock", "open", "openai"]).default("mock"),

  // ── open provider (자체호스팅 vLLM / Ollama) ──
  // ⚠️ 외부(공인 IP) 엔드포인트로 설정하면 사용자 PII가 제3자로 전송된다.
  // URL 형식 검증은 LLM_PROVIDER=open 조건부로만 수행(플레이스홀더 값이 Zod를 깨지 않도록)
  OPEN_LLM_BASE_URL: z.string().optional(),
  OPEN_LLM_API_KEY: z.string().min(1).default("not-needed"),
  OPEN_LLM_MODEL: z.string().min(1).optional(),
  OPEN_LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),

  // ── openai provider (OpenAI 공식 API) ──
  // ⚠️ 사용자 메시지가 OpenAI로 전송된다. 코드가 전송 전 PII를 자동 마스킹한다.
  OPENAI_API_KEY: z.string().min(1).optional(),
  // 권장: gpt-4o-mini(비용↓), gpt-4o(정확도↑)
  OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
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
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_MODEL: process.env.OPENAI_MODEL,
    OPENAI_TIMEOUT_MS: process.env.OPENAI_TIMEOUT_MS,
  });

  if (env.LLM_PROVIDER === "open" && (!env.OPEN_LLM_BASE_URL || !env.OPEN_LLM_MODEL)) {
    throw new Error(
      "LLM_PROVIDER=open이면 OPEN_LLM_BASE_URL과 OPEN_LLM_MODEL 환경변수가 필요합니다.",
    );
  }
  if (env.LLM_PROVIDER === "openai" && !env.OPENAI_API_KEY) {
    throw new Error("LLM_PROVIDER=openai이면 OPENAI_API_KEY 환경변수가 필요합니다.");
  }

  return env;
}
