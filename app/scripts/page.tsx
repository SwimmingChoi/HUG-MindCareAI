import { Card, PageHeader, SectionTitle } from "@/components/ui/Card";
import { RESPONSE_SCRIPTS, RESET_PHRASES } from "@/lib/content/scripts";

// 문제고객 대응 스크립트 연습 화면 (PLAN §4-F, §7 스크립트 연습 탭)
export default function ScriptsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="문제고객 대응 스크립트"
        subtitle="상황별로 정중하게 선을 긋는 문장을 미리 연습해 두면 한결 든든합니다."
      />

      {/* 시나리오 카드는 데스크탑에서 2열로 배치 */}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {RESPONSE_SCRIPTS.map((s) => (
          <Card key={s.id} className="h-full">
            <SectionTitle>{s.scenario}</SectionTitle>
            <p className="rounded-xl bg-calm-50 p-3 text-sm leading-relaxed text-calm-800">
              “{s.script}”
            </p>
          </Card>
        ))}
      </div>

      <Card className="bg-calm-100/50">
        <SectionTitle>다음 응대 전 리셋 문장</SectionTitle>
        <ul className="space-y-1.5 text-sm leading-relaxed text-calm-700">
          {RESET_PHRASES.map((p) => (
            <li key={p}>“{p}”</li>
          ))}
        </ul>
      </Card>

      <p className="px-1 text-center text-xs text-calm-400">
        역할극(롤플레이)과 상사 보고 문장 생성은 Phase 2에서 제공됩니다.
      </p>
    </div>
  );
}
