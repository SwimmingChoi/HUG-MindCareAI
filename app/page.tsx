import Link from "next/link";
import { Card, SectionTitle } from "@/components/ui/Card";
import { RECOVERY_ACTIONS } from "@/lib/content/recovery";

// 홈 화면 (PLAN §7.2)
export default function HomePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-calm-800">오늘 괜찮으셨나요?</h1>
        <p className="mt-1 text-sm text-calm-500">
          힘든 응대 후, 잠시 마음을 정리하는 시간을 가져보세요.
        </p>
      </div>

      {/* 데스크탑은 2열 그리드, 모바일은 단일 컬럼 */}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {/* 오늘 상태 체크인 카드 */}
        <Card className="h-full">
          <SectionTitle>오늘 상태 체크인</SectionTitle>
          <p className="mb-3 text-sm text-calm-600">
            지금의 감정과 스트레스를 1분 안에 기록해 보세요.
          </p>
          <Link
            href="/incident"
            className="inline-block rounded-xl bg-calm-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-calm-700"
          >
            상태 기록하기
          </Link>
        </Card>

        {/* 사건 후 회복 CTA */}
        <Link href="/incident" className="block h-full">
          <Card className="h-full border-calm-300 bg-calm-100/60 transition hover:bg-calm-100">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🌿</span>
              <div>
                <p className="font-semibold text-calm-800">방금 힘든 고객응대가 있었나요?</p>
                <p className="text-sm text-calm-600">5분 디브리핑으로 마음을 진정시켜요.</p>
              </div>
            </div>
          </Card>
        </Link>

        {/* 추천 회복 루틴 */}
        <Card className="h-full">
          <SectionTitle>추천 회복 루틴</SectionTitle>
          <ul className="space-y-1.5 text-sm text-calm-700">
            {RECOVERY_ACTIONS.slice(0, 4).map((action) => (
              <li key={action} className="flex items-center gap-2">
                <span className="text-calm-400">•</span>
                {action}
              </li>
            ))}
          </ul>
        </Card>

        {/* 상담기관 빠른 연결 */}
        <Link href="/resources" className="block h-full">
          <Card className="h-full transition hover:bg-calm-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🆘</span>
                <div>
                  <p className="font-semibold text-calm-800">상담기관 안내</p>
                  <p className="text-sm text-calm-600">공공 상담기관·전문 상담 정보를 확인해요.</p>
                </div>
              </div>
              <span className="text-calm-400">›</span>
            </div>
          </Card>
        </Link>
      </div>

      <p className="px-1 pt-2 text-center text-xs leading-relaxed text-calm-400">
        HUG는 의료 서비스가 아니며 진단·치료를 제공하지 않습니다.
        <br />
        개인 기록은 회사·관리자에게 제공되지 않습니다.
      </p>
    </div>
  );
}
