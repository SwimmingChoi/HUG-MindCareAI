// 상담기관 리소스 타입 정의 (PLAN §9.6 ReferralResource)
// 주의: 전화번호/기관 정보는 resources.json에서만 읽고 코드에 하드코딩하지 않는다.

export type ResourceCategory =
  | "emergency" // 109, 112, 119 등 긴급
  | "mental_health" // 정신건강 위기/상담
  | "voucher" // 심리상담 바우처
  | "worker_health" // 근로자건강센터/직업트라우마센터
  | "eap" // 근로복지넷 EAP
  | "local"; // 지역 기관

export type ReferralResource = {
  id: string;
  name: string;
  phone?: string;
  url?: string;
  category: ResourceCategory;
  /** 앱 내 노출 조건 키 목록 (예: "suicide_ideation", "panic") */
  displayCondition: string[];
  description: string;
  sourceUrl: string;
  /** 정보 검증일 (YYYY-MM-DD). 출시 전 재검증 필수 */
  lastVerifiedAt: string;
};

// 상담기관 화면 필터 (PLAN §7.4)
export type ResourceFilter =
  | "emergency_now" // 지금 위험해요
  | "ongoing_distress" // 우울/불안이 계속돼요
  | "customer_abuse" // 고객 폭언/협박을 겪었어요
  | "professional_counseling" // 전문 상담을 받고 싶어요
  | "sme" // 회사가 중소기업/협력사예요
  | "find_local"; // 내 주변 기관을 찾고 싶어요
