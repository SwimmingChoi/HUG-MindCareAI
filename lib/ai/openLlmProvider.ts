// 오픈 LLM provider (자체호스팅 Ollama/vLLM 또는 OpenAI-호환 호스팅).
// OpenAI SDK의 baseURL만 바꿔 동일 코드로 여러 런타임을 지원한다.
//
// 안전:
// - 출력은 신뢰하지 않는다. JSON 추출 → zod 검증 후에만 사용하고, 실패 시 throw(폴백).
// - LLM은 분류만 한다. 응답 본문(상담 텍스트)은 사용하지 않는다.
// - client는 생성자에서 1회 생성해 앱 수명주기로 관리한다(요청마다 생성 금지).

import OpenAI from "openai";
import type { LlmProvider, LlmRiskAssessment } from "@/lib/ai/types";
import { LlmRiskOutputSchema, LLM_RISK_JSON_SCHEMA } from "@/lib/ai/types";
import { buildRiskClassifyMessages } from "@/lib/ai/prompts";
import { redact } from "@/lib/privacy/redaction";

export type OpenLlmProviderOptions = {
  baseURL: string;
  apiKey: string;
  model: string;
  timeoutMs?: number;
};

// 분류 입력 길이 상한(DoS·비용·인젝션 표면 억제). 분류는 짧은 메시지 대상이라 충분.
const MAX_INPUT_CHARS = 4000;
// 응답은 JSON 한 줄이므로 응답 토큰을 작게 묶는다.
const MAX_OUTPUT_TOKENS = 256;
// 결정적 분류를 위한 고정 seed(temperature 0과 함께 재현성 확보, VLLM_API_GUIDE §4.4).
const CLASSIFY_SEED = 7;

/**
 * baseURL이 loopback/사설망(자체호스팅)인지 판정한다.
 * 외부 엔드포인트면 PII가 제3자로 전송되므로 전송 전 마스킹한다.
 * 파싱 실패 시 외부로 간주(보수적 → 마스킹 적용).
 */
export function isLocalEndpoint(baseURL: string): boolean {
  try {
    const { hostname } = new URL(baseURL);
    if (hostname === "localhost" || hostname === "host.docker.internal") return true;
    if (hostname.endsWith(".local")) return true;
    // IPv6 loopback은 URL.hostname에서 브래킷이 포함된다("[::1]")
    if (hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]") return true;
    if (/^10\./.test(hostname)) return true;
    if (/^192\.168\./.test(hostname)) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(hostname)) return true;
    return false;
  } catch {
    return false;
  }
}

/** 응답 문자열에서 첫 JSON 객체를 추출한다(코드펜스·앞뒤 텍스트 제거) */
function extractJsonObject(raw: string): unknown {
  const fenced = raw.replace(/```(?:json)?/gi, "").trim();
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("LLM 응답에서 JSON 객체를 찾지 못했습니다.");
  }
  return JSON.parse(fenced.slice(start, end + 1));
}

export class OpenLlmProvider implements LlmProvider {
  private readonly client: OpenAI;
  private readonly model: string;
  /** 외부 엔드포인트면 전송 전 PII 마스킹 (자체호스팅은 원문으로 분류 정확도 유지) */
  private readonly redactBeforeSend: boolean;

  constructor(opts: OpenLlmProviderOptions) {
    // Ollama 등 키가 불필요한 런타임을 위해 apiKey는 더미여도 동작한다.
    this.client = new OpenAI({
      baseURL: opts.baseURL,
      apiKey: opts.apiKey,
      timeout: opts.timeoutMs ?? 8000,
      maxRetries: 1,
    });
    this.model = opts.model;
    this.redactBeforeSend = !isLocalEndpoint(opts.baseURL);
  }

  async classifyRisk(message: string): Promise<LlmRiskAssessment> {
    // 길이 상한 → (외부면) PII 마스킹. 마스킹은 고객명/전화/계약번호만 가리고
    // 위험 신호어("죽고 싶다" 등)는 보존하므로 분류 정확도 손실은 미미하다.
    const trimmed = message.length > MAX_INPUT_CHARS ? message.slice(0, MAX_INPUT_CHARS) : message;
    const payload = this.redactBeforeSend ? redact(trimmed) : trimmed;

    // vLLM은 guided_json으로 출력 스키마를 강제하고, 다른 런타임은 이 필드를 무시하고
    // response_format(json_object) + 프롬프트 지시 + 파서로 보완한다.
    const requestBody = {
      model: this.model,
      messages: buildRiskClassifyMessages(payload),
      temperature: 0, // 결정론적 분류
      seed: CLASSIFY_SEED,
      max_tokens: MAX_OUTPUT_TOKENS,
      response_format: { type: "json_object" },
      guided_json: LLM_RISK_JSON_SCHEMA, // vLLM 전용(비표준) — 출력 L0~L4 강제
    };

    const res = await this.client.chat.completions.create(
      requestBody as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
    );

    const raw = res.choices[0]?.message?.content ?? "";
    // 추출·검증 실패 시 throw → riskClassifier가 규칙 결과만으로 안전하게 진행한다.
    const parsed = LlmRiskOutputSchema.parse(extractJsonObject(raw));

    return { ...parsed, model: this.model };
  }
}
