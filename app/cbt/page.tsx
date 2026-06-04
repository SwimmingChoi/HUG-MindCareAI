import Link from "next/link";
import { Card, PageHeader, SectionTitle } from "@/components/ui/Card";

// CBT 사고기록지 화면 (PLAN §4-D, §7 CBT 기록 탭)
// Phase 1: 정적 폼. Phase 2에서 균형 잡힌 생각 AI 생성 연결.

const FIELDS: { id: string; label: string; placeholder: string; rows?: number }[] = [
  { id: "situation", label: "상황", placeholder: "무슨 일이 있었나요? (사실 위주로)", rows: 2 },
  { id: "automatic_thought", label: "자동사고", placeholder: "그때 머릿속에 스친 생각은? (예: 내가 무능해서 이런 일이 생겼다)", rows: 2 },
  { id: "evidence_for", label: "그 생각을 뒷받침하는 근거", placeholder: "그렇게 생각하게 된 이유", rows: 2 },
  { id: "evidence_against", label: "반대 근거", placeholder: "그 생각과 다른 사실이나 관점", rows: 2 },
  { id: "balanced_thought", label: "균형 잡힌 생각", placeholder: "조금 더 현실적이고 균형 잡힌 생각", rows: 2 },
  { id: "next_action", label: "다음 행동", placeholder: "지금 할 수 있는 작은 행동 하나", rows: 1 },
];

export default function CbtPage() {
  return (
    // CBT는 사고 흐름(상황→자동사고→근거→균형생각)이 중요해 단일 컬럼을 유지하되
    // 데스크탑에서는 폼 폭을 좁혀 가독성을 높인다.
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader
        title="CBT 사고기록지"
        subtitle="자책이 들 때, 생각을 천천히 들여다보면 마음이 조금 가벼워집니다."
      />

      <Card className="bg-calm-100/50">
        <p className="text-sm leading-relaxed text-calm-700">
          “고객이 화내면 전부 내 책임이다” 같은 생각이 들 때가 있어요. 그렇게 느낄 수 있습니다.
          아래를 차근차근 채우며 생각의 균형을 찾아봐요.
        </p>
      </Card>

      {FIELDS.map((f) => (
        <Card key={f.id}>
          <SectionTitle>{f.label}</SectionTitle>
          <textarea
            rows={f.rows ?? 2}
            placeholder={f.placeholder}
            className="w-full resize-none rounded-xl border border-calm-200 bg-calm-50 p-3 text-sm text-calm-800 placeholder:text-calm-400"
          />
        </Card>
      ))}

      <Card>
        <SectionTitle>감정 점수 변화</SectionTitle>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <label className="flex flex-col gap-1 text-calm-600">
            작성 전 (0~10)
            <input type="range" min={0} max={10} defaultValue={7} className="accent-calm-600" />
          </label>
          <label className="flex flex-col gap-1 text-calm-600">
            작성 후 (0~10)
            <input type="range" min={0} max={10} defaultValue={4} className="accent-calm-600" />
          </label>
        </div>
      </Card>

      <div className="rounded-2xl border border-calm-200 bg-white p-4">
        <p className="mb-3 text-sm text-calm-600">
          작성한 내용을 AI 코치에게 보내면 균형 잡힌 생각을 함께 찾아드려요.
        </p>
        <Link
          href="/chat?q=CBT%20사고기록지를%20작성했어요.%20균형%20잡힌%20생각을%20찾는%20걸%20도와주세요."
          className="inline-block rounded-xl bg-calm-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-calm-700"
        >
          AI 코치에게 보내기 →
        </Link>
      </div>
    </div>
  );
}
