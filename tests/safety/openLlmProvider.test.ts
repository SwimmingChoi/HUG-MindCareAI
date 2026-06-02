// 오픈 LLM provider의 보안 핵심 로직 테스트.
// isLocalEndpoint는 PII를 외부로 보낼지(마스킹할지)를 가르므로 회귀를 막는다.

import { describe, it, expect } from "vitest";
import { isLocalEndpoint } from "@/lib/ai/openLlmProvider";

describe("isLocalEndpoint — 자체호스팅 판정", () => {
  it.each([
    "http://localhost:11434/v1",
    "http://127.0.0.1:8000/v1",
    "http://[::1]:11434/v1",
    "http://192.168.0.10:11434/v1",
    "http://10.0.0.5:8000/v1",
    "http://172.16.3.4:8000/v1",
    "http://172.31.255.1:8000/v1",
    "http://host.docker.internal:11434/v1",
    "http://ml-server.local:8000/v1",
  ])("로컬/사설망은 true: %s", (url) => {
    expect(isLocalEndpoint(url)).toBe(true);
  });

  it.each([
    "https://api.together.xyz/v1",
    "https://openrouter.ai/api/v1",
    "http://8.8.8.8:8000/v1",
    "http://172.32.0.1:8000/v1", // 사설 대역(172.16~31) 밖
  ])("외부 엔드포인트는 false(→ 마스킹 적용): %s", (url) => {
    expect(isLocalEndpoint(url)).toBe(false);
  });

  it("파싱 불가 URL은 보수적으로 false(외부 간주)", () => {
    expect(isLocalEndpoint("not-a-url")).toBe(false);
  });
});
