"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, PageHeader, SectionTitle } from "@/components/ui/Card";
import {
  INCIDENT_TYPES,
  EMOTION_LABELS,
  BODY_SIGNALS,
  GROUNDING_STEPS,
  NEXT_ACTIONS,
} from "@/lib/content/recovery";

function SelectChip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center rounded-full border px-3 py-1 text-sm transition ${
        selected
          ? "border-calm-600 bg-calm-600 font-semibold text-white"
          : "border-calm-200 bg-calm-50 text-calm-700 hover:border-calm-400 hover:bg-calm-100"
      }`}
    >
      {label}
    </button>
  );
}

export default function IncidentPage() {
  const [situation, setSituation] = useState("");
  const [incidentType, setIncidentType] = useState<string | null>(null);
  const [emotions, setEmotions] = useState<string[]>([]);
  const [intensity, setIntensity] = useState(5);
  const [bodySignals, setBodySignals] = useState<string[]>([]);
  const [nextAction, setNextAction] = useState<string | null>(null);

  function toggleEmotion(e: string) {
    setEmotions((prev) => (prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]));
  }
  function toggleBody(b: string) {
    setBodySignals((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  }

  // /chat 으로 상황 요약을 전달할 수 있도록 쿼리 파라미터 구성
  const summary = [
    situation && `상황: ${situation}`,
    incidentType && `고객 행동: ${INCIDENT_TYPES.find((t) => t.id === incidentType)?.label}`,
    emotions.length && `감정: ${emotions.join(", ")} (강도 ${intensity})`,
    bodySignals.length && `신체 반응: ${bodySignals.join(", ")}`,
    nextAction && `다음 행동: ${NEXT_ACTIONS.find((a) => a.id === nextAction)?.label}`,
  ]
    .filter(Boolean)
    .join(" / ");

  const hasInput = situation || incidentType || emotions.length > 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="사건 후 5분 회복"
        subtitle="방금 있었던 일을 천천히 정리해 볼게요. 무엇이든 괜찮습니다."
      />

      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card className="h-full md:col-span-2">
          <SectionTitle>1. 무슨 일이 있었나요?</SectionTitle>
          <textarea
            rows={3}
            value={situation}
            onChange={(e) => setSituation(e.target.value)}
            placeholder="1~3문장으로 적어 주세요. (예: 보상 결과를 설명하다 고객이 고성을 냈다)"
            className="w-full resize-none rounded-xl border border-calm-200 bg-calm-50 p-3 text-sm text-calm-800 placeholder:text-calm-400"
          />
        </Card>

        <Card className="h-full">
          <SectionTitle>2. 고객 행동 유형</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {INCIDENT_TYPES.map((t) => (
              <SelectChip
                key={t.id}
                label={t.label}
                selected={incidentType === t.id}
                onClick={() => setIncidentType(incidentType === t.id ? null : t.id)}
              />
            ))}
          </div>
        </Card>

        <Card className="h-full">
          <SectionTitle>3. 지금 감정과 강도</SectionTitle>
          <div className="mb-3 flex flex-wrap gap-2">
            {EMOTION_LABELS.map((e) => (
              <SelectChip
                key={e}
                label={e}
                selected={emotions.includes(e)}
                onClick={() => toggleEmotion(e)}
              />
            ))}
          </div>
          <label className="text-xs text-calm-500">감정 강도 (0~10): {intensity}</label>
          <input
            type="range"
            min={0}
            max={10}
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            className="w-full accent-calm-600"
          />
        </Card>

        <Card className="h-full">
          <SectionTitle>4. 몸의 반응</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {BODY_SIGNALS.map((b) => (
              <SelectChip
                key={b}
                label={b}
                selected={bodySignals.includes(b)}
                onClick={() => toggleBody(b)}
              />
            ))}
          </div>
        </Card>

        <Card className="h-full">
          <SectionTitle>6. 다음 행동 하나만 정해요</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {NEXT_ACTIONS.map((a) => (
              <SelectChip
                key={a.id}
                label={a.label}
                selected={nextAction === a.id}
                onClick={() => setNextAction(nextAction === a.id ? null : a.id)}
              />
            ))}
          </div>
        </Card>

        <Card className="bg-calm-100/50 md:col-span-2">
          <SectionTitle>5. 90초 안정화 루틴</SectionTitle>
          {/* 왼쪽에 1·2·3, 오른쪽에 4·5 (column-first grid) */}
          <ol className="grid grid-cols-2 grid-rows-3 gap-2 [grid-auto-flow:column]">
            {GROUNDING_STEPS.map((step, i) => (
              <li key={step.id} className="flex gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-calm-600 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium text-calm-800">{step.title}</p>
                  <p className="text-calm-600">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {/* AI 보내기 버튼 */}
      <div className="rounded-2xl border border-calm-200 bg-white p-4">
        <p className="mb-3 text-sm text-calm-600">
          작성한 내용을 바탕으로 AI 코치와 함께 감정을 정리해볼 수 있어요.
        </p>
        <Link
          href={hasInput ? `/chat?q=${encodeURIComponent(summary || "방금 힘든 일이 있었어요")}` : "/chat"}
          className="inline-block rounded-xl bg-calm-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-calm-700"
        >
          AI 코치에게 보내기 →
        </Link>
      </div>
    </div>
  );
}
