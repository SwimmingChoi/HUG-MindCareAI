import { PageHeader } from "@/components/ui/Card";
import ResourceList from "@/components/resources/ResourceList";
import { getAllResources } from "@/lib/resources/resourceRouter";

// 상담기관 화면 (PLAN §4-H, §7.4)
export default function ResourcesPage() {
  // 기관 정보는 서버에서 resources.json 단일 출처로부터 읽는다 (하드코딩 금지).
  const resources = getAllResources();

  return (
    <div>
      <PageHeader
        title="상담기관 안내"
        subtitle="상황에 맞는 공공 상담기관과 전문 상담 정보를 연결해 드려요."
      />
      <ResourceList resources={resources} />

      <p className="mt-5 px-1 text-center text-xs leading-relaxed text-calm-400">
        모든 전화번호·기관 정보는 공식/공공 출처를 기준으로 하며, 출시 전 재검증됩니다.
        <br />
        한국 외 지역에서는 해당 국가의 응급번호를 이용해 주세요.
      </p>
    </div>
  );
}
