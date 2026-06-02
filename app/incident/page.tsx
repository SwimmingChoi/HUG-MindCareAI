import { Card, PageHeader, SectionTitle, Chip } from "@/components/ui/Card";
import {
  INCIDENT_TYPES,
  EMOTION_LABELS,
  BODY_SIGNALS,
  GROUNDING_STEPS,
  NEXT_ACTIONS,
} from "@/lib/content/recovery";

// 사건 후 회복 화면 (PLAN §4-C, §7.3)
// Phase 1: 정적 플로우 안내. Phase 2에서 입력 저장 + AI 디브리핑 연결.
export default function IncidentPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="사건 후 5분 회복"
        subtitle="방금 있었던 일을 천천히 정리해 볼게요. 무엇이든 괜찮습니다."
      />

      {/* 데스크탑은 2열 그리드, 안정화 루틴은 전체폭(col-span-2) */}
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card className="h-full md:col-span-2">
          <SectionTitle>1. 무슨 일이 있었나요?</SectionTitle>
          <textarea
            rows={3}
            placeholder="1~3문장으로 적어 주세요. (예: 보상 결과를 설명하다 고객이 고성을 냈다)"
            className="w-full resize-none rounded-xl border border-calm-200 bg-calm-50 p-3 text-sm text-calm-800 placeholder:text-calm-400"
          />
        </Card>

        <Card className="h-full">
          <SectionTitle>2. 고객 행동 유형</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {INCIDENT_TYPES.map((t) => (
              <Chip key={t.id}>{t.label}</Chip>
            ))}
          </div>
        </Card>

        <Card className="h-full">
          <SectionTitle>3. 지금 감정과 강도</SectionTitle>
          <div className="mb-3 flex flex-wrap gap-2">
            {EMOTION_LABELS.map((e) => (
              <Chip key={e}>{e}</Chip>
            ))}
          </div>
          <label className="text-xs text-calm-500">감정 강도 (0~10)</label>
          <input type="range" min={0} max={10} defaultValue={5} className="w-full accent-calm-600" />
        </Card>

        <Card className="h-full">
          <SectionTitle>4. 몸의 반응</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {BODY_SIGNALS.map((b) => (
              <Chip key={b}>{b}</Chip>
            ))}
          </div>
        </Card>

        <Card className="h-full">
          <SectionTitle>6. 다음 행동 하나만 정해요</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {NEXT_ACTIONS.map((a) => (
              <Chip key={a.id}>{a.label}</Chip>
            ))}
          </div>
        </Card>

        <Card className="bg-calm-100/50 md:col-span-2">
          <SectionTitle>5. 90초 안정화 루틴</SectionTitle>
          {/* 단계는 데스크탑에서 2열로 펼쳐 한눈에 본다 */}
          <ol className="grid gap-2 sm:grid-cols-2">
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

      <p className="px-1 text-center text-xs text-calm-400">
        입력 저장과 AI 디브리핑은 다음 단계(Phase 2~3)에서 제공됩니다.
      </p>
    </div>
  );
}
