// OpenAI 공식 API provider.
// Structured Outputs(response_format: json_schema)으로 L0~L4 출력을 스펙 수준에서 강제한다.
// vLLM의 guided_json보다 정밀하고, 스키마 불일치 시 OpenAI가 자체적으로 재시도한다.
//
// 보안: api.openai.com은 외부 엔드포인트이므로 전송 전 PII 마스킹을 적용한다.

import OpenAI from "openai";
import type { LlmProvider, LlmRiskAssessment } from "@/lib/ai/types";
import { LlmRiskOutputSchema, LLM_RISK_JSON_SCHEMA } from "@/lib/ai/types";
import { buildRiskClassifyMessages } from "@/lib/ai/prompts";
import { redact } from "@/lib/privacy/redaction";

export type OpenAiProviderOptions = {
  apiKey: string;
  model: string;
  timeoutMs?: number;
};

const MAX_INPUT_CHARS = 4000;
const MAX_OUTPUT_TOKENS = 256;
const CLASSIFY_SEED = 7;

export class OpenAiProvider implements LlmProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(opts: OpenAiProviderOptions) {
    this.client = new OpenAI({
      apiKey: opts.apiKey,
      timeout: opts.timeoutMs ?? 8000,
      maxRetries: 1,
    });
    this.model = opts.model;
  }

  async classifyRisk(message: string): Promise<LlmRiskAssessment> {
    // OpenAI는 외부 서비스이므로 항상 PII 마스킹 적용
    const trimmed = message.length > MAX_INPUT_CHARS ? message.slice(0, MAX_INPUT_CHARS) : message;
    const payload = redact(trimmed);

    const res = await this.client.chat.completions.create({
      model: this.model,
      messages: buildRiskClassifyMessages(payload),
      temperature: 0,
      seed: CLASSIFY_SEED,
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      stream: false,
      // Structured Outputs: 스키마를 벗어난 출력은 OpenAI가 자체 재시도
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "risk_classification",
          strict: true,
          schema: LLM_RISK_JSON_SCHEMA,
        },
      },
    });

    const raw = res.choices[0]?.message?.content ?? "";
    const parsed = LlmRiskOutputSchema.parse(JSON.parse(raw));
    return { ...parsed, model: this.model };
  }
}
