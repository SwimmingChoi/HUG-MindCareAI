// 위기 응급 메시지 테스트 — PLAN §5.3, §5.4, §19.2.
// 핵심: 본문에 전화번호 하드코딩이 없고, 기관 정보는 주입값으로만 노출된다.

import { describe, it, expect } from "vitest";
import {
  buildCrisisResponse,
  resolveCrisisScenario,
  type CrisisScenario,
  type ResourceProvider,
} from "@/lib/safety/crisisResponses";
import type { ReferralResource } from "@/lib/resources/types";

const ALL_SCENARIOS: CrisisScenario[] = [
  "suicide_self_harm",
  "harm_to_others",
  "occupational_trauma",
  "mental_health_crisis",
];

// 전화번호 형태(예: 109, 1577-0199, 010-1234-5678)를 탐지하는 정규식
const PHONE_LIKE = /\b\d{2,4}(?:-\d{3,4})?(?:-\d{4})?\b|\b\d{3,}\b/;

describe("resolveCrisisScenario — 우선순위", () => {
  it("자살·자해 신호 → suicide_self_harm", () => {
    expect(resolveCrisisScenario(["suicide_ideation"])).toBe("suicide_self_harm");
    expect(resolveCrisisScenario(["self_harm", "harm_to_others"])).toBe("suicide_self_harm");
  });
  it("타해 신호 → harm_to_others", () => {
    expect(resolveCrisisScenario(["harm_to_others"])).toBe("harm_to_others");
    expect(resolveCrisisScenario(["threat"])).toBe("harm_to_others");
  });
  it("직업트라우마 신호 → occupational_trauma", () => {
    expect(resolveCrisisScenario(["occupational_trauma"])).toBe("occupational_trauma");
    expect(resolveCrisisScenario(["sexual_harassment"])).toBe("occupational_trauma");
  });
  it("그 외(공황 등) → mental_health_crisis 기본값", () => {
    expect(resolveCrisisScenario(["panic"])).toBe("mental_health_crisis");
    expect(resolveCrisisScenario([])).toBe("mental_health_crisis");
  });
});

describe("buildCrisisResponse — 하드코딩 금지(§19.2)", () => {
  it.each(ALL_SCENARIOS)("[%s] 본문에 전화번호가 박혀있지 않다", (scenario) => {
    const { message } = buildCrisisResponse(scenario);
    expect(PHONE_LIKE.test(message)).toBe(false);
  });

  it.each(ALL_SCENARIOS)("[%s] 단독 대응 암시 문구가 없다", (scenario) => {
    const { message } = buildCrisisResponse(scenario);
    expect(message).not.toContain("제가 계속");
    expect(message).not.toContain("해결해드리");
    expect(message).not.toContain("해결해 드리");
  });
});

describe("buildCrisisResponse — 기관 주입", () => {
  it("자살·자해 시나리오는 핵심 핫라인을 노출한다", () => {
    const { resources } = buildCrisisResponse("suicide_self_harm");
    const phones = resources.map((r) => r.phone);
    expect(phones).toContain("109");
    expect(phones).toContain("1577-0199");
    expect(phones).toContain("112");
    expect(phones).toContain("119");
  });

  it("주입된 ResourceProvider만 사용한다(하드코딩 0건 격리 검증)", () => {
    const fake: ReferralResource = {
      id: "fake_hotline",
      name: "테스트 핫라인",
      phone: "000",
      category: "emergency",
      displayCondition: [],
      description: "테스트",
      sourceUrl: "https://example.com",
      lastVerifiedAt: "2026-06-02",
    };
    const rp: ResourceProvider = {
      getCrisisHotlines: () => [fake],
      getResourcesByCondition: () => [fake],
    };
    const { resources } = buildCrisisResponse("suicide_self_harm", rp);
    expect(resources).toEqual([fake]);
  });

  it("직업트라우마 시나리오는 condition 기반 기관을 조립한다", () => {
    const trauma: ReferralResource = {
      id: "trauma_center",
      name: "직업트라우마센터",
      phone: "1588-6497",
      category: "worker_health",
      displayCondition: ["occupational_trauma"],
      description: "트라우마 상담",
      sourceUrl: "https://example.com",
      lastVerifiedAt: "2026-06-02",
    };
    const rp: ResourceProvider = {
      getCrisisHotlines: () => [],
      getResourcesByCondition: (c) => (c === "occupational_trauma" ? [trauma] : []),
    };
    const { resources } = buildCrisisResponse("occupational_trauma", rp);
    expect(resources.map((r) => r.id)).toContain("trauma_center");
  });
});
