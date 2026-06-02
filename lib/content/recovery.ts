// 안정화 루틴 / 감정 라벨 / 사건 유형 등 정적 콘텐츠 (PLAN §4, §20).

// 안정화 루틴 모듈 (PLAN §4-E)
export type GroundingStep = {
  id: string;
  title: string;
  detail: string;
  /** 권장 소요 시간(초) */
  durationSec: number;
};

export const GROUNDING_STEPS: GroundingStep[] = [
  { id: "breath", title: "4-6 호흡", detail: "4초 들이쉬고 6초 내쉬기를 5회 반복합니다.", durationSec: 60 },
  { id: "54321", title: "5-4-3-2-1 그라운딩", detail: "보이는 것 5, 들리는 것 4, 만질 것 3, 냄새 2, 맛 1을 천천히 찾습니다.", durationSec: 90 },
  { id: "relax", title: "어깨·턱·손 이완", detail: "어깨를 내리고 턱과 손의 힘을 천천히 뺍니다.", durationSec: 30 },
  { id: "water", title: "물 한 잔 마시기", detail: "천천히 물을 마시며 호흡을 가다듬습니다.", durationSec: 20 },
  { id: "walk", title: "2분 걷기", detail: "자리에서 잠시 벗어나 2분간 걷습니다.", durationSec: 120 },
];

// 감정 라벨 (PLAN §20.1)
export const EMOTION_LABELS: string[] = [
  "분노", "억울함", "수치심", "불안", "두려움", "무력감",
  "죄책감", "피로", "멍함", "슬픔", "긴장", "혼란",
];

// 고객 행동 유형 (PLAN §4-C)
export const INCIDENT_TYPES: { id: string; label: string }[] = [
  { id: "verbal_abuse", label: "폭언" },
  { id: "blame", label: "비난" },
  { id: "claim_dispute", label: "보상 불복" },
  { id: "threat", label: "협박성 발언" },
  { id: "sexual_harassment", label: "성희롱" },
  { id: "repeat_complaint", label: "반복 민원" },
  { id: "long_call", label: "장시간 항의" },
  { id: "other", label: "기타" },
];

// 몸 반응 (PLAN §4-C)
export const BODY_SIGNALS: string[] = [
  "심장 두근거림", "손 떨림", "얼굴 화끈거림", "눈물", "멍함", "소화불편", "긴장",
];

// 사건 후 다음 행동 (PLAN §4-C)
export const NEXT_ACTIONS: { id: string; label: string }[] = [
  { id: "breath_before_next", label: "다음 고객 전 호흡" },
  { id: "record", label: "사건 기록" },
  { id: "share_manager", label: "관리자 공유" },
  { id: "rest", label: "잠시 휴식" },
  { id: "check_resources", label: "상담기관 확인" },
  { id: "cbt", label: "CBT 사고기록지 작성" },
];

// 회복 행동 예시 (PLAN §20.5)
export const RECOVERY_ACTIONS: string[] = [
  "물 한 잔 마시기",
  "4-6 호흡 5회",
  "자리에서 2분 걷기",
  "손과 어깨 힘 빼기",
  "감정 점수 다시 매기기",
  "사건 기록 3줄 남기기",
];
