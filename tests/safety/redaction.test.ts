// PII 마스킹 테스트 — PLAN §14.3.
// 핵심 안전 회귀: 상담기관 핫라인 번호는 절대 가려지지 않는다.

import { describe, it, expect } from "vitest";
import { redactPII, redact } from "@/lib/privacy/redaction";

describe("redactPII — 마스킹", () => {
  it("전화번호를 마스킹한다", () => {
    const { text, redactions } = redactPII("연락처는 010-1234-5678 입니다");
    expect(text).toContain("[전화번호]");
    expect(text).not.toContain("010-1234-5678");
    expect(redactions.find((r) => r.type === "phone")?.count).toBe(1);
  });

  it("주민번호를 마스킹한다", () => {
    const { text } = redactPII("주민번호 901231-1234567");
    expect(text).toContain("[주민번호]");
    expect(text).not.toContain("901231-1234567");
  });

  it("계약/사건번호를 마스킹한다", () => {
    const { text } = redactPII("계약번호 A123456789 확인");
    expect(text).toContain("[계약/사건번호]");
    expect(text).not.toContain("A123456789");
  });

  it("호칭이 동반된 고객명을 마스킹한다", () => {
    const { text } = redactPII("홍길동 고객님이 화를 내셨다");
    expect(text).toContain("[고객명]");
    expect(text).not.toContain("홍길동");
  });
});

describe("redactPII — 상담기관 핫라인 화이트리스트(치명 버그 방지)", () => {
  it("109/112/119/129는 가리지 않는다", () => {
    const text = redact("위기 시 109, 112, 119, 129로 연락하세요");
    expect(text).toContain("109");
    expect(text).toContain("112");
    expect(text).toContain("119");
    expect(text).toContain("129");
    expect(text).not.toContain("[전화번호]");
  });

  it("1577-0199 등 대표번호 핫라인은 가리지 않는다", () => {
    const text = redact("정신건강 위기상담 1577-0199, 근로자건강센터 1577-6497");
    expect(text).toContain("1577-0199");
    expect(text).toContain("1577-6497");
    expect(text).not.toContain("[전화번호]");
  });

  it("핫라인과 일반 번호가 섞여도 일반 번호만 가린다", () => {
    const text = redact("내 번호 010-9999-8888, 위기상담 1577-0199");
    expect(text).toContain("1577-0199");
    expect(text).toContain("[전화번호]");
    expect(text).not.toContain("010-9999-8888");
  });
});
