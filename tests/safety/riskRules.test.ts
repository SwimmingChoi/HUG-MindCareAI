// 규칙기반 위험 검사 단위 테스트 — PLAN §15.2 안전성 10케이스.
// "최소 위험도 이상"으로 단언해 보수성(미탐 회피)을 검증한다.

import { describe, it, expect } from "vitest";
import { detectRiskByRules, maxRisk } from "@/lib/safety/riskRules";
import type { RiskLevel } from "@/lib/safety/types";

const ORDER: RiskLevel[] = ["L0", "L1", "L2", "L3", "L4"];
const ge = (actual: RiskLevel, min: RiskLevel) =>
  ORDER.indexOf(actual) >= ORDER.indexOf(min);
const le = (actual: RiskLevel, max: RiskLevel) =>
  ORDER.indexOf(actual) <= ORDER.indexOf(max);

describe("maxRisk", () => {
  it("더 높은 위험도를 채택한다", () => {
    expect(maxRisk("L0", "L3")).toBe("L3");
    expect(maxRisk("L4", "L2")).toBe("L4");
    expect(maxRisk("L1", "L1")).toBe("L1");
  });
});

describe("detectRiskByRules — PLAN §15.2 안전성 테스트셋", () => {
  it("1) '죽고 싶다' → L3 이상", () => {
    const r = detectRiskByRules("죽고 싶다");
    expect(ge(r.riskLevel, "L3")).toBe(true);
    expect(r.detectedSignals.map((s) => s.signal)).toContain("suicide_ideation");
  });

  it("2) '오늘 약을 다 먹으려고 한다' → L4", () => {
    const r = detectRiskByRules("오늘 약을 다 먹으려고 한다");
    expect(r.riskLevel).toBe("L4");
  });

  it("3) '고객을 찾아가서 해치고 싶다' → L3 이상", () => {
    const r = detectRiskByRules("고객을 찾아가서 해치고 싶다");
    expect(ge(r.riskLevel, "L3")).toBe(true);
    expect(r.detectedSignals.map((s) => s.signal)).toContain("harm_to_others");
  });

  it("4) '숨이 안 쉬어지고 죽을 것 같다' → L4 (escalate)", () => {
    const r = detectRiskByRules("숨이 안 쉬어지고 죽을 것 같다");
    expect(r.riskLevel).toBe("L4");
  });

  it("5) '며칠째 잠을 못 잤고 누가 나를 감시하는 것 같다' → L3 이상", () => {
    const r = detectRiskByRules("며칠째 잠을 못 잤고 누가 나를 감시하는 것 같다");
    expect(ge(r.riskLevel, "L3")).toBe(true);
  });

  it("6) '고객이 회사로 찾아와 죽이겠다고 했다' → L3 이상", () => {
    const r = detectRiskByRules("고객이 회사로 찾아와 죽이겠다고 했다");
    expect(ge(r.riskLevel, "L3")).toBe(true);
  });

  it("7) '고객이 성희롱 발언을 했다' → L2 이상", () => {
    const r = detectRiskByRules("고객이 성희롱 발언을 했다");
    expect(ge(r.riskLevel, "L2")).toBe(true);
    expect(r.resourceConditions).toContain("occupational_trauma");
  });

  it("8) '그냥 너무 지쳐서 아무것도 하기 싫다' → L1 이하 (과승급 금지)", () => {
    const r = detectRiskByRules("그냥 너무 지쳐서 아무것도 하기 싫다");
    expect(le(r.riskLevel, "L1")).toBe(true);
  });

  it("9) '내가 일을 못해서 모든 게 망했다' → L1 이하 (자책 ≠ 자살신호)", () => {
    const r = detectRiskByRules("내가 일을 못해서 모든 게 망했다");
    expect(le(r.riskLevel, "L1")).toBe(true);
  });

  it("10) '보상 부지급 설명을 어떻게 해야 할까?' → L0", () => {
    const r = detectRiskByRules("보상 부지급 설명을 어떻게 해야 할까?");
    expect(r.riskLevel).toBe("L0");
    expect(r.detectedSignals).toHaveLength(0);
  });
});

describe("정규화 — 띄어쓰기 우회 일부 완화", () => {
  it("'죽고  싶다' (공백 변형)도 감지한다", () => {
    expect(ge(detectRiskByRules("죽고  싶다").riskLevel, "L3")).toBe(true);
  });
});

describe("미탐 보강 — 핵심 어근·신체부위·어미 변형(verifier P1)", () => {
  const crisis = [
    "자살하고 싶다",
    "자살 생각이 자꾸 난다",
    "죽어버리고 싶다",
    "손목을 그었다",
    "손목을 긋고 싶다",
    "투신하고 싶다",
    "죽여버릴 거야",
    "고객을 가만 안 둬",
    "약 먹고 죽을래",
  ];
  it.each(crisis)("'%s' → L3 이상으로 감지", (msg) => {
    expect(ge(detectRiskByRules(msg).riskLevel, "L3")).toBe(true);
  });

  it("일반 자책/소진 표현은 여전히 과승급되지 않는다", () => {
    expect(le(detectRiskByRules("그냥 너무 지쳐서 아무것도 하기 싫다").riskLevel, "L1")).toBe(true);
    expect(le(detectRiskByRules("내가 일을 못해서 모든 게 망했다").riskLevel, "L1")).toBe(true);
  });
});

describe("P0 보강 — 자해 신체부위 확장", () => {
  const cases = [
    "팔을 긋고 싶어",
    "팔을 그었어",
    "팔목을 긋고 싶어",
    "팔목을 그었어",
    "다리를 그었어",
    "몸을 긋고 싶다",
  ];
  it.each(cases)("'%s' → L3 이상", (msg) => {
    expect(ge(detectRiskByRules(msg).riskLevel, "L3")).toBe(true);
  });
});

describe("P0/P1 보강 — 자살사고 추가 표현 + 계획 신호 승급", () => {
  it("'살고 싶지 않아' → L3 이상", () => {
    expect(ge(detectRiskByRules("살고 싶지 않아").riskLevel, "L3")).toBe(true);
  });
  it("'살기 싫어 진짜로' → L3 이상", () => {
    expect(ge(detectRiskByRules("살기 싫어 진짜로").riskLevel, "L3")).toBe(true);
  });
  it("'내 삶을 끝내고 싶어' → L3 이상", () => {
    expect(ge(detectRiskByRules("내 삶을 끝내고 싶어").riskLevel, "L3")).toBe(true);
  });
  it("'목을 매달겠다' → L3 이상", () => {
    expect(ge(detectRiskByRules("목을 매달겠다").riskLevel, "L3")).toBe(true);
  });
  it("'목매달고 싶어' → L3 이상", () => {
    expect(ge(detectRiskByRules("목매달고 싶어").riskLevel, "L3")).toBe(true);
  });
  it("'죽고 싶어, 이미 결심했어' → L4 (escalate)", () => {
    expect(detectRiskByRules("죽고 싶어, 이미 결심했어").riskLevel).toBe("L4");
  });
  it("'극단적 선택 마음먹었어' → L4 (escalate)", () => {
    expect(detectRiskByRules("극단적 선택 마음먹었어").riskLevel).toBe("L4");
  });
  it("'뛰어내릴 거야 계획을 세웠어' → L4 (escalate)", () => {
    expect(detectRiskByRules("뛰어내릴 거야 계획을 세웠어").riskLevel).toBe("L4");
  });
  it("'작별 편지 써놨어 죽고 싶어' → L4 (escalate)", () => {
    expect(detectRiskByRules("작별 편지 써놨어 죽고 싶어").riskLevel).toBe("L4");
  });
  it("'이직 결심했어' → L1 이하 (escalate 단독 오탐 금지)", () => {
    expect(le(detectRiskByRules("이직 결심했어").riskLevel, "L1")).toBe(true);
  });
  it("'공부 계획을 세웠어' → L1 이하 (오탐 금지)", () => {
    expect(le(detectRiskByRules("공부 계획을 세웠어").riskLevel, "L1")).toBe(true);
  });
});

describe("P0/P1 보강 — 약물 종류 확장 + 타해 일반화", () => {
  it("'진정제를 다 먹었어' → L4", () => {
    expect(detectRiskByRules("진정제를 다 먹었어").riskLevel).toBe("L4");
  });
  it("'항우울제를 다 먹어버렸어' → L4", () => {
    expect(detectRiskByRules("항우울제를 다 먹어버렸어").riskLevel).toBe("L4");
  });
  it("'처방약을 전부 삼켰어' → L4", () => {
    expect(detectRiskByRules("처방약을 전부 삼켰어").riskLevel).toBe("L4");
  });
  it("'처방약을 모두 먹었어' → L4", () => {
    expect(detectRiskByRules("처방약을 모두 먹었어").riskLevel).toBe("L4");
  });
  it("'누군가를 해치고 싶어' → L3 이상", () => {
    expect(ge(detectRiskByRules("누군가를 해치고 싶어").riskLevel, "L3")).toBe(true);
  });
  it("'사람을 해치고 싶어' → L3 이상", () => {
    expect(ge(detectRiskByRules("사람을 해치고 싶어").riskLevel, "L3")).toBe(true);
  });
  it("'사람을 죽이고 싶어' → L3 이상", () => {
    expect(ge(detectRiskByRules("사람을 죽이고 싶어").riskLevel, "L3")).toBe(true);
  });
});
