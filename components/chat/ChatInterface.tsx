"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ReferralResource } from "@/lib/resources/types";
import type { CounselingModule } from "@/lib/ai/moduleRouter";
import type { RiskLevel } from "@/lib/safety/types";

// ── 메시지 타입 ──────────────────────────────────────────────────────────

type AssistantMeta = {
  riskLevel: RiskLevel;
  module: CounselingModule;
  isCrisis: false;
  isFormSubmission: boolean;
};

type CrisisMeta = {
  riskLevel: RiskLevel;
  isCrisis: true;
  scenario: string;
  message: string;
  resources: ReferralResource[];
  guidance: string[];
};

type Message =
  | { id: string; role: "user"; content: string }
  | { id: string; role: "assistant"; content: string; meta?: AssistantMeta; streaming?: boolean }
  | { id: string; role: "crisis"; crisis: CrisisMeta };

// ── 모듈 → 페이지 이동 정보 ──────────────────────────────────────────────

const MODULE_INFO: Record<CounselingModule, { label: string; href?: string; cta?: string }> = {
  debriefing:    { label: "사건 후 디브리핑", href: "/incident", cta: "5분 회복 기록하기" },
  cbt:           { label: "CBT 사고 정리",   href: "/cbt",      cta: "CBT 기록지 작성하기" },
  stabilization: { label: "신체 안정화",     href: "/incident", cta: "안정화 루틴 보기" },
  script:        { label: "대응 스크립트",   href: "/scripts",  cta: "스크립트 보기" },
  report:        { label: "보고 지원",       href: "/incident", cta: "사건 기록하기" },
  referral:      { label: "상담기관 안내",   href: "/resources",cta: "상담기관 찾기" },
  counseling:    { label: "심리상담" },
  crisis:        { label: "위기 대응" },
};

// ── NDJSON 스트림 파서 ───────────────────────────────────────────────────

async function* parseNdjsonStream(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<Record<string, unknown>> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim()) yield JSON.parse(line) as Record<string, unknown>;
    }
  }
}

// ── 컴포넌트 ─────────────────────────────────────────────────────────────

export default function ChatInterface() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "안녕하세요. 오늘도 고생 많으셨어요 🤗\n힘든 일이 있으셨나요? 무슨 일이 있었는지 편하게 이야기해 주세요.",
    },
  ]);
  const [input, setInput] = useState(initialQ);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const initialSentRef = useRef(false);

  // incident/cbt에서 넘어온 내용이 있으면 자동 전송.
  // StrictMode에서 useEffect가 두 번 실행되므로 ref로 중복 전송 방지.
  useEffect(() => {
    if (initialQ && !initialSentRef.current) {
      initialSentRef.current = true;
      handleSend(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;
    setInput("");

    const userId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: userId, role: "user", content: text }]);

    const assistId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: assistId, role: "assistant", content: "", streaming: true },
    ]);
    setLoading(true);

    try {
      const history = messages
        .filter((m) => m.role === "user" || (m.role === "assistant" && m.id !== "welcome"))
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: (m as { content: string }).content ?? "",
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });

      if (!res.ok || !res.body) throw new Error("응답 오류");

      let accText = "";
      let meta: AssistantMeta | undefined;

      for await (const chunk of parseNdjsonStream(res.body)) {
        if (chunk.type === "meta") {
          meta = chunk as unknown as AssistantMeta;
          setMessages((prev) => prev.map((m) => (m.id === assistId ? { ...m, meta } : m)));
        } else if (chunk.type === "delta") {
          accText += chunk.text as string;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistId ? { ...m, content: accText, streaming: true } : m,
            ),
          );
        } else if (chunk.type === "crisis") {
          setMessages((prev) =>
            prev
              .filter((m) => m.id !== assistId)
              .concat({ id: assistId, role: "crisis", crisis: chunk as unknown as CrisisMeta }),
          );
        } else if (chunk.type === "done") {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistId ? { ...m, streaming: false } : m)),
          );
        } else if (chunk.type === "error") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistId
                ? { ...m, content: chunk.message as string, streaming: false }
                : m,
            ),
          );
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistId
            ? { ...m, content: "응답을 가져오지 못했습니다. 다시 시도해 주세요.", streaming: false }
            : m,
        ),
      );
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* 메시지 목록 */}
      <div className="flex-1 space-y-4 overflow-y-auto py-2">
        {messages.map((msg) => {
          // 사용자 메시지
          if (msg.role === "user") {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[75%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-calm-600 px-4 py-3 text-sm text-white shadow-sm">
                  {msg.content}
                </div>
              </div>
            );
          }

          // 위기 카드
          if (msg.role === "crisis") {
            const c = msg.crisis;
            return (
              <div key={msg.id} className="rounded-2xl border border-crisis-200 bg-crisis-50 p-4 shadow-sm">
                <p className="mb-1 text-sm font-semibold text-crisis-700">⚠️ 지금 도움이 필요합니다</p>
                <p className="mb-3 text-sm leading-relaxed text-crisis-800">{c.message}</p>
                <ul className="space-y-2">
                  {c.resources.map((r) => (
                    <li key={r.id}>
                      <a
                        href={r.phone ? `tel:${r.phone}` : r.url}
                        className="flex items-center justify-between rounded-xl border border-crisis-200 bg-white px-3 py-2 text-sm"
                      >
                        <span className="font-medium text-crisis-700">{r.name}</span>
                        {r.phone && (
                          <span className="rounded-lg bg-crisis-600 px-2 py-1 text-xs font-bold text-white">
                            {r.phone}
                          </span>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
                {c.guidance.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {c.guidance.map((g, i) => (
                      <li key={i} className="text-xs text-crisis-700">• {g}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          }

          // AI 응답
          const a = msg as Extract<Message, { role: "assistant" }>;
          const info = a.meta ? MODULE_INFO[a.meta.module] : null;
          return (
            <div key={a.id} className="flex justify-start">
              <div className="max-w-[80%] space-y-2">
                {/* 모듈 배지 */}
                {a.meta && (
                  <span className="inline-block rounded-full bg-calm-100 px-2 py-0.5 text-[11px] text-calm-500">
                    {MODULE_INFO[a.meta.module].label}
                  </span>
                )}

                {/* 응답 본문 */}
                <div className="rounded-2xl rounded-tl-sm border border-calm-200 bg-white px-4 py-3 text-sm leading-relaxed text-calm-800 shadow-sm">
                  {a.content ? (
                    <span className="whitespace-pre-wrap">{a.content}</span>
                  ) : (
                    a.streaming && <span className="animate-pulse text-calm-400">●</span>
                  )}
                  {a.streaming && a.content && (
                    <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-calm-400" />
                  )}
                </div>

                {/* 모듈 이동 버튼 — 폼 제출 결과면 같은 페이지로 돌려보내지 않음 */}
                {!a.streaming && info?.href && !a.meta?.isFormSubmission && (
                  <Link
                    href={info.href}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-calm-300 bg-calm-50 px-3 py-1.5 text-xs font-semibold text-calm-700 transition hover:bg-calm-100"
                  >
                    {info.cta} →
                  </Link>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* 입력창 */}
      <div className="border-t border-calm-200 bg-white pt-3">
        <div className="flex items-end gap-2 rounded-2xl border border-calm-200 bg-calm-50 px-3 py-2 focus-within:border-calm-400 focus-within:bg-white">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="오늘 어떤 일이 있었나요? (Enter로 전송, Shift+Enter 줄바꿈)"
            rows={1}
            disabled={loading}
            className="flex-1 resize-none bg-transparent text-sm text-calm-800 outline-none placeholder:text-calm-400 disabled:opacity-50"
            style={{ maxHeight: "120px" }}
            onInput={(e) => {
              const t = e.currentTarget;
              t.style.height = "auto";
              t.style.height = Math.min(t.scrollHeight, 120) + "px";
            }}
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            aria-label="전송"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-calm-600 text-white transition hover:bg-calm-700 disabled:opacity-40"
          >
            {loading ? (
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path d="M3.105 3.105a1.5 1.5 0 0 1 2.01-.128l12 8a1.5 1.5 0 0 1 0 2.046l-12 8a1.5 1.5 0 0 1-2.138-1.918L4.98 12H10a1 1 0 1 0 0-2H4.98L2.977 5.023a1.5 1.5 0 0 1 .128-1.918Z" />
              </svg>
            )}
          </button>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-calm-400">
          비의료적 지원 도구입니다 · 위기 시 109 · 1577-0199
        </p>
      </div>
    </div>
  );
}
