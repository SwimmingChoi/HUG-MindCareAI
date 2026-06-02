// 개인정보(PII) 비식별 마스킹 (PLAN §14.2, §14.3).
// 저장·로깅 직전 경계에서 호출한다. 분류는 원문으로, 저장은 마스킹본으로.
//
// 한계(중요): 이름 마스킹은 NER 없이는 불완전하다. 한국어 이름은 일반명사와
// 형태로 구분되지 않으므로 "호칭 동반" 휴리스틱만 제공하며 완전 비식별을 보장하지 않는다.
// 안전 트레이드오프상 미탐(개인정보 노출)보다 약간의 오탐(일반어 마스킹)을 허용한다.

import { getAllResources } from "@/lib/resources/resourceRouter";

export type RedactedType = "rrn" | "phone" | "contract" | "name";

export type RedactionResult = {
  /** 마스킹된 텍스트 */
  text: string;
  /** 무엇을 몇 개 가렸는지(원문 미포함) */
  redactions: Array<{ type: RedactedType; count: number }>;
};

const TOKENS: Record<RedactedType, string> = {
  rrn: "[주민번호]",
  phone: "[전화번호]",
  contract: "[계약/사건번호]",
  name: "[고객명]",
};

// 주민번호 → 전화번호 → 계약번호 순으로 긴/구체 패턴을 먼저 적용한다.
const RRN_RE = /\d{6}[-\s.]?[1-4]\d{6}/g;
// 휴대폰 / 지역번호 / 대표번호(15xx·16xx·18xx)
const PHONE_RE =
  /01[016-9][-\s.]?\d{3,4}[-\s.]?\d{4}|0\d{1,2}[-\s.]?\d{3,4}[-\s.]?\d{4}|1[5-9]\d{2}[-\s.]?\d{4}/g;
// 영문 1자 + 숫자 6자 이상 (예: A123456789)
const CONTRACT_RE = /[A-Za-z]\d{6,}/g;
// 한글 이름(2~4자) + 호칭. 호칭은 긴 것부터 매칭한다.
const NAME_RE = /[가-힣]{2,4}\s?(?:고객님|고객|사장님|선생님|님|씨)/g;

/** 전화번호 비교용 정규화(숫자만) */
function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

/**
 * 상담기관 핫라인 번호 화이트리스트. resources.json의 phone 값을 단일 출처로 동적 로드한다.
 * (하드코딩 금지 — 109/112/119/1577-0199 등이 가려지면 위기 안내가 사라지는 치명 버그 방지)
 */
function getHotlineDigits(): Set<string> {
  return new Set(
    getAllResources()
      .map((r) => r.phone)
      .filter((p): p is string => Boolean(p))
      .map(digitsOnly),
  );
}

/**
 * 고객 PII를 마스킹한다 (PLAN §14.3).
 * 상담기관 핫라인 번호는 마스킹하지 않는다(화이트리스트).
 */
export function redactPII(input: string): RedactionResult {
  const hotlines = getHotlineDigits();
  const counts: Record<RedactedType, number> = { rrn: 0, phone: 0, contract: 0, name: 0 };

  let text = input.replace(RRN_RE, () => {
    counts.rrn += 1;
    return TOKENS.rrn;
  });

  text = text.replace(PHONE_RE, (m) => {
    // 상담기관 번호는 가리지 않는다
    if (hotlines.has(digitsOnly(m))) return m;
    counts.phone += 1;
    return TOKENS.phone;
  });

  text = text.replace(CONTRACT_RE, () => {
    counts.contract += 1;
    return TOKENS.contract;
  });

  text = text.replace(NAME_RE, () => {
    counts.name += 1;
    return TOKENS.name;
  });

  const redactions = (Object.keys(counts) as RedactedType[])
    .filter((t) => counts[t] > 0)
    .map((type) => ({ type, count: counts[type] }));

  return { text, redactions };
}

/** 마스킹된 텍스트만 필요할 때 */
export function redact(input: string): string {
  return redactPII(input).text;
}
