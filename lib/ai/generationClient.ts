// 코칭 응답 스트리밍 생성 클라이언트.
// 분류(classifyRisk)와 역할이 달라 별도 모듈로 분리한다(JSON 출력 vs 텍스트 스트리밍).
// provider.ts와 동일한 env를 사용해 일관된 엔드포인트로 호출한다.

import OpenAI from "openai";
import { loadLlmEnv } from "@/lib/ai/env";
import type { ChatMessage } from "@/lib/ai/types";

function buildClient(): OpenAI {
  const env = loadLlmEnv();
  if (env.LLM_PROVIDER === "openai") {
    return new OpenAI({ apiKey: env.OPENAI_API_KEY!, timeout: env.OPENAI_TIMEOUT_MS, maxRetries: 1 });
  }
  if (env.LLM_PROVIDER === "open") {
    return new OpenAI({
      baseURL: env.OPEN_LLM_BASE_URL!,
      apiKey: env.OPEN_LLM_API_KEY,
      timeout: env.OPEN_LLM_TIMEOUT_MS,
      maxRetries: 1,
    });
  }
  // mock: 클라이언트가 없으므로 null 반환, generateStream에서 처리
  return null as unknown as OpenAI;
}

function getModel(): string {
  const env = loadLlmEnv();
  if (env.LLM_PROVIDER === "openai") return env.OPENAI_MODEL;
  if (env.LLM_PROVIDER === "open") return env.OPEN_LLM_MODEL ?? "gemma-4-31B-it";
  return "mock";
}

const MOCK_RESPONSES: Record<string, string> = {
  debriefing:
    "방금 힘든 상황이 있었군요. 어떤 일이 있었는지 천천히 이야기해 주세요. " +
    "지금 느껴지는 감정을 그대로 표현해도 괜찮습니다.",
  cbt:
    "그 상황에서 그런 생각이 드는 것은 자연스러운 반응입니다. " +
    "조금 더 들여다볼게요 — 그 생각을 뒷받침하는 근거는 무엇인가요?",
  stabilization:
    "지금 몸이 많이 긴장되어 있는 것 같아요. 먼저 호흡을 함께 가다듬어 볼까요? " +
    "코로 4초 동안 천천히 들이쉬고, 입으로 6초 동안 내쉬어 보세요.",
  script:
    "어떤 유형의 고객 상황인지 조금 더 알려주시면 맞는 문장을 찾아드릴게요. " +
    "예를 들어 고성, 보상 불만, 협박 중 어떤 상황이었나요?",
  report:
    "관리자에게 보고할 내용을 함께 정리해 드릴게요. " +
    "언제, 어떤 상황이었는지, 어떤 영향이 있었는지 순서대로 알려주세요.",
  referral:
    "며칠째 이런 상태가 이어지고 있다면, 전문 상담을 받아보시는 것도 좋은 선택입니다. " +
    "근로자건강센터(1577-6497)에서 직업 스트레스 관련 상담을 무료로 받으실 수 있어요.",
  crisis:
    "지금은 AI와 대화보다 사람의 도움이 우선입니다. " +
    "자살예방상담전화 109, 정신건강 위기상담 1577-0199로 바로 연락해 주세요.",
};

/**
 * 코칭 응답을 스트리밍으로 생성한다.
 * mock 모드에서는 정적 응답을 청크 단위로 흘린다.
 */
export async function* generateStream(
  messages: ChatMessage[],
  module: string,
): AsyncGenerator<string> {
  const env = loadLlmEnv();

  if (env.LLM_PROVIDER === "mock") {
    // mock: 단어 단위로 흘려 스트리밍 UX 시뮬레이션
    const text = MOCK_RESPONSES[module] ?? MOCK_RESPONSES.debriefing;
    for (const word of text.split(" ")) {
      yield word + " ";
      await new Promise((r) => setTimeout(r, 40));
    }
    return;
  }

  const client = buildClient();
  const model = getModel();

  const stream = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.7,
    max_completion_tokens: 512,
    stream: true,
  });

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}
