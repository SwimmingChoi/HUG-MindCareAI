import { Card, PageHeader, SectionTitle } from "@/components/ui/Card";

// 내 기록 화면 (PLAN §7.1 내 기록 탭)
// Phase 1: 빈 상태 안내. Phase 3에서 체크인/사건/CBT 기록 및 감정 추세 표시.
export default function RecordsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="내 기록"
        subtitle="나의 회복 기록은 오직 나만 볼 수 있습니다."
      />

      {/* 데스크탑은 빈 상태와 개인정보 안내를 2열로 나란히 */}
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card className="h-full bg-calm-100/50">
          <SectionTitle>아직 기록이 없어요</SectionTitle>
          <p className="text-sm leading-relaxed text-calm-700">
            상태 체크인과 사건 후 회복, CBT 기록을 남기면 이곳에서 감정 점수의 변화를 모아 볼 수 있어요.
          </p>
        </Card>

        <Card className="h-full">
          <SectionTitle>개인정보 안내</SectionTitle>
          <ul className="space-y-1.5 text-sm text-calm-700">
            <li className="flex gap-2">
              <span className="text-calm-400">•</span> 개인 상담 내용은 회사·관리자에게 제공되지 않습니다.
            </li>
            <li className="flex gap-2">
              <span className="text-calm-400">•</span> 회사에는 개인을 식별할 수 없는 집계 통계만 제공됩니다.
            </li>
            <li className="flex gap-2">
              <span className="text-calm-400">•</span> 언제든 내 기록의 삭제를 요청할 수 있습니다.
            </li>
          </ul>
        </Card>
      </div>

      <p className="px-1 text-center text-xs text-calm-400">
        기록 저장과 감정 추세 그래프는 Phase 3에서 제공됩니다.
      </p>
    </div>
  );
}
