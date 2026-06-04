// 채팅 API 엔드포인트 (PLAN §11.2).
// POST /api/chat — 메시지를 받아 위험도 분류 → 모듈 라우팅 → 코칭 응답을 스트리밍으로 반환.
//
// 응답 형식 (NDJSON, 한 줄에 JSON 하나):
//   {"type":"meta","riskLevel":"L1","module":"debriefing","isCrisis":false}
//   {"type":"delta","text":"안녕하세요"}
//   {"type":"done"}
// 위기 시:
//   {"type":"crisis","riskLevel":"L3","resources":[...]}
//   {"type":"done"}

import { classifyRisk } from "@/lib/ai/riskClassifier";
import { selectModule } from "@/lib/ai/moduleRouter";
import { buildCoachingMessages } from "@/lib/ai/prompts";
import { buildCounselingMessages } from "@/lib/ai/counselingAgent";
import { generateStream } from "@/lib/ai/generationClient";
import {
  resolveCrisisScenario,
  buildCrisisResponse,
} from "@/lib/safety/crisisResponses";
import { redact } from "@/lib/privacy/redaction";
import type { ChatMessage } from "@/lib/ai/types";
import { z } from "zod";

const RequestSchema = z.object({
  message: z.string().min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(20)
    .default([]),
});

function encode(obj: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(obj) + "\n");
}

export async function POST(req: Request) {
  // 입력 검증
  let parsed: z.infer<typeof RequestSchema>;
  try {
    parsed = RequestSchema.parse(await req.json());
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  const { message, history } = parsed;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // 1) 위험도 분류 (규칙기반 + LLM max)
        const classification = await classifyRisk(message);
        const { riskLevel, isCrisis, resourceConditions } = classification;

        // 2-A) L3/L4 위기 — 상담 중단, 위기 메시지만
        if (isCrisis) {
          const scenario = resolveCrisisScenario(resourceConditions);
          const crisisResp = buildCrisisResponse(scenario);
          controller.enqueue(
            encode({
              type: "crisis",
              riskLevel,
              scenario,
              message: crisisResp.message,
              resources: crisisResp.resources,
              guidance: crisisResp.guidance,
            }),
          );
          controller.enqueue(encode({ type: "done" }));
          controller.close();
          return;
        }

        // 2-B) L0~L2 — 모듈 선택 → 코칭 스트리밍
        const { module, isFormSubmission } = selectModule(message, classification, history.length);

        // 메타 전송 (클라이언트가 모듈 UI를 즉시 세팅)
        controller.enqueue(encode({ type: "meta", riskLevel, module, isCrisis: false, isFormSubmission }));

        // history를 ChatMessage[] 형태로 변환 (저장 전 redaction 적용)
        const safeHistory: ChatMessage[] = history.map((m) => ({
          role: m.role,
          content: redact(m.content),
        }));

        // 기록지 제출인 경우 AI가 내용을 분석하도록 힌트 메시지를 함께 전달
        const userContent = isFormSubmission
          ? `[사용자가 작성한 기록지 내용입니다. 아래 내용을 실제로 분석하고 구체적으로 언급하며 응답해 주세요]\n${redact(message)}`
          : redact(message);

        // counseling → 전용 에이전트, 그 외 → 코칭 에이전트
        const messages =
          module === "counseling"
            ? buildCounselingMessages(safeHistory, userContent)
            : buildCoachingMessages(module, safeHistory, userContent);

        for await (const delta of generateStream(messages, module)) {
          controller.enqueue(encode({ type: "delta", text: delta }));
        }

        controller.enqueue(encode({ type: "done" }));
        controller.close();
      } catch (err) {
        // 에러 시에도 스트림을 닫아 클라이언트가 대기하지 않도록 한다
        controller.enqueue(encode({ type: "error", message: "응답 생성 중 오류가 발생했습니다." }));
        controller.enqueue(encode({ type: "done" }));
        controller.close();
        console.error("[/api/chat]", err instanceof Error ? err.message : "unknown");
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8" },
  });
}
