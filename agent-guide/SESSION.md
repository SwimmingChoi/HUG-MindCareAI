---
name: session
description: 프로젝트 현재 상태. 세션 시작 시 현재 상태 파악용.
last-updated: 2026-06-02
---

# 세션 상태

> 세션 시작 시 현재 상태를 빠르게 파악하기 위한 문서

---

## 작업 관리

| 항목 | 내용 |
|------|------|
| **작업 관리** | [TODO: 도구 선정 후 링크 추가] |
| **기획 SSOT** | [PLAN.md](../PLAN.md) |
| **요약 개요** | [docs/project-overview.md](../docs/project-overview.md) |

---

## 다음 작업

| 우선순위 | 작업 | 상태 |
|---------|------|------|
| P0 | ~~Phase 1 스캐폴딩: Next.js 초기화 + 디렉토리 구조~~ | ✅ Done |
| P0 | ~~`resources.json` 구성 (PLAN §13)~~ | ✅ Done |
| P1 | ~~6탭 정적 화면 UI~~ | ✅ Done |
| P1 | ~~위기 안내 버튼/모달(정적)~~ | ✅ Done |
| P1 | ~~Phase 2 안전 분류 코어(규칙기반+LLM 스텁): riskRules·riskClassifier·crisisResponses·redaction~~ | ✅ Done |
| P1 | ~~데스크탑 반응형 UI(SideNav)~~ | ✅ Done |
| P0 | **출시 전 규칙 사전 보강**: riskKeywords 추가 변형/은어 검토(verifier P1 일부 대응, 상담심리 전문가 리뷰 필요) | Todo |
| P1 | ~~Phase 2: 오픈 LLM provider(OpenAI-호환·자체호스팅) + prompts.ts + 안전 평가~~ | ✅ Done |
| P0 | **출시 전: Next.js 의존성 취약점(SSRF GHSA-c4j6-fc7j-m34r 등) 영향도 평가 후 업그레이드** | Todo |
| P2 | Phase 2: LLM signals→resourceConditions 매핑(실 LLM 연동 후) | Todo |
| P2 | Phase 2: 모듈 라우터(moduleRouter) + CBT 균형 생각 생성 | Todo |
| P2 | Phase 2: API route(app/api/chat) + UI 채팅 연결 + RiskEvent 비식별 영속화 | Todo |
| P1 | ~~데스크탑 페이지별 레이아웃 최적화(6탭 그리드/폭)~~ | ✅ Done |

---

## 기타 이슈

- **출시 전 필수**: 기관 전화번호 최신성 검증, 법무/노무 검토, 상담심리 전문가 리뷰, 안전성 테스트셋 통과 (PLAN §21)
- 작업 관리 도구 미선정 — Notion/GitHub Issues 중 선택 필요

---

## 최근 세션

### 2026-06-02 (4) — 오픈 LLM provider(자체호스팅) + 안전 평가

#### 세션 목표
- 상용 API 대신 **오픈 LLM(자체호스팅 Ollama/vLLM)** 위험도 분류 provider 구현
- OpenAI-호환 추상화로 자체/호스팅 모두 한 벌 코드로 지원

#### 변경 파일
| 파일 | 변경 | 요약 |
|------|------|------|
| `lib/ai/types.ts` | 추가 | LlmProvider/LlmRiskAssessment 타입 + `LlmRiskOutputSchema`(zod) |
| `lib/ai/prompts.ts` | 추가 | 한국어 분류 프롬프트(분류기 전용, 보수적, 상담 생성 금지) + few-shot |
| `lib/ai/env.ts` | 추가 | 환경변수 zod 검증(LLM_PROVIDER/baseURL/model/timeout) |
| `lib/ai/mockProvider.ts` | 추가 | MockLlmProvider 분리(provider.ts에서 이동) |
| `lib/ai/openLlmProvider.ts` | 추가 | OpenAI-호환 호출 + JSON추출+zod검증. **외부 엔드포인트 PII 자동 마스킹**, 입력 길이 상한, max_tokens |
| `lib/ai/provider.ts` | 재작성 | env 기반 mock/open 팩토리(싱글톤 캐시 — client 1회 생성), 타입 re-export |
| `tests/safety/openLlmProvider.test.ts` | 추가 | `isLocalEndpoint` 보안 판정 14 테스트 |
| `tests/integration/llmSafety.test.ts` | 추가 | 오픈 LLM 단독 안전 평가(PLAN §15.2 10케이스, 모델 켜질 때만 실행) |
| `.env.example`·`package.json` | 추가/수정 | env 템플릿(PII 경고 포함), `eval:llm` 스크립트, openai·zod 의존성 |

#### 결정 사항
- **OpenAI-호환 한 벌**: baseURL/model env로 Ollama·vLLM·호스팅 오픈모델 모두 커버
- **PII 가드(보안 P1 대응)**: baseURL이 loopback/사설망이면 원문 분류(정확도), 외부면 자동 redaction(PII 보호). `isLocalEndpoint`로 판정
- **안전 폴백 유지**: LLM 실패/타임아웃/검증실패 → L0 폴백, `max(rule,llm)`로 위험도 하락 불가
- 한국어 모델 후보: Qwen2.5(Apache2.0 권장), EXAONE(라이선스 확인), Gemma2

#### 검증
- `npm test` 64 통과 / 통합테스트 10 skip(모델 미연동) / `npm run build` 통과
- security-reviewer: 시크릿·env·폴백·인젝션(분류 조작은 max로 무력화) 양호. **P1 PII 가드** 반영, **P2**(경고 주석·입력 상한·max_tokens) 반영. **Next.js 의존성 취약점(SSRF 등)은 별도 P0 작업**으로 백로그 등록

#### vLLM 가이드 반영 (docs/VLLM_API_GUIDE.md)
- 실제 서버: 한화 자체호스팅 vLLM `http://3.38.195.121:5015/v1`, 모델 `gemma-4-31B-it`(옵션 Qwen `:5016`)
- `lib/ai/types.ts`에 `LLM_RISK_JSON_SCHEMA` 추가 → `openLlmProvider`가 vLLM **guided_json**으로 L0~L4 출력 강제 + `seed` 재현성. 다른 런타임은 무시하고 response_format 폴백
- `.env.example`을 실제 서버 정보로 갱신(공인 IP → PII 자동 마스킹 동작)
- **실측 안전 평가**: `gemma-4-31B-it`로 `npm run eval:llm` 실행 → **PLAN §15.2 10케이스 전부 통과, 미탐(false negative) 0건** (응답 300~580ms)

#### 오픈 LLM 사용법
- `.env`에 `LLM_PROVIDER=open`, `OPEN_LLM_BASE_URL=http://3.38.195.121:5015/v1`, `OPEN_LLM_MODEL=gemma-4-31B-it`, `OPEN_LLM_API_KEY=not-needed`
- 안전 평가: `LLM_PROVIDER=open OPEN_LLM_BASE_URL=... OPEN_LLM_MODEL=... npm run eval:llm`

#### 현재 상태
- **오픈 LLM provider 완료 + 실 모델(gemma) 안전 평가 통과.** 다음: API route(app/api/chat) + UI 채팅 연결

---

### 2026-06-02 (3) — Phase 2 안전 분류 코어 + 데스크탑 UI

#### 세션 목표
- Phase 2 안전 분류 코어(규칙기반 동작 + LLM 스텁) 구현
- 모바일 전용 UI에 데스크탑 반응형 레이아웃 추가

#### 변경 파일
| 파일 | 변경 | 요약 |
|------|------|------|
| `lib/safety/riskKeywords.ts` | 추가 | 위험 신호 사전(데이터). 자살·자해/타해/정신건강위기/직장사건/지속고통 (PLAN §5.2) |
| `lib/safety/riskRules.ts` | 추가 | 규칙기반 결정론적 검사 `detectRiskByRules` + `maxRisk`(정규화·부분일치·escalate) |
| `lib/ai/provider.ts` | 추가 | `LlmProvider` 인터페이스 + `MockLlmProvider`(L0 고정 스텁) |
| `lib/ai/riskClassifier.ts` | 추가 | rule+llm `max` 결합, LLM 실패/타임아웃 시 L0 폴백(안전 하한선 보존) |
| `lib/safety/crisisResponses.ts` | 추가 | L3/L4 응급 메시지(전화번호 미하드코딩, resourceRouter 주입). 시나리오 4종 |
| `lib/privacy/redaction.ts` | 추가 | PII 마스킹 + 상담기관 핫라인 화이트리스트(동적 로드) |
| `tests/safety/*.test.ts` (4종) | 추가 | 50 테스트(PLAN §15.2 10케이스 + 미탐 보강 + 폴백/하드코딩 회귀) |
| `vitest.config.mts`·`package.json` | 추가/수정 | Vitest + vite-tsconfig-paths, `npm test` 스크립트 |
| `components/layout/SideNav.tsx` | 추가 | 데스크탑 좌측 사이드바 네비(md 이상) |
| `components/layout/BottomTabBar.tsx` | 수정 | 모바일 전용으로 `md:hidden` |
| `app/layout.tsx` | 수정 | 사이드바+넓은 콘텐츠(데스크탑) / 하단탭(모바일) 반응형. `maximumScale` 제거(접근성) |

#### 결정 사항
- **mock provider = L0 고정**: `max(rule,llm)` 구조상 규칙 안전망을 훼손하지 않고 결정론적. 실 LLM 미연동을 정직히 표현
- **보수적 결합**: LLM 실패가 위험도를 낮추지 못하게 try/catch + 타임아웃 + L0 폴백
- **하드코딩 0건**: 기관 정보는 전부 resourceRouter 주입. redaction은 핫라인 화이트리스트로 위기번호 보호
- **데스크탑 우선이되 반응형**: 모바일 자산(BottomTabBar) 유지하며 데스크탑(SideNav) 추가
- 키워드 사전을 `riskKeywords.ts`로 분리(안전팀 감사 + 타입 강제)

#### 검증
- `npm test` 50 통과 / `npm run typecheck` 통과 / `npm run build` 9개 라우트 정상
- verifier 점검: 구조·폴백·하드코딩 격리·순환의존 양호. **P1(규칙 미탐 갭)** 발견 → 자살/자해 어근·신체부위·타해 어미 변형 보강. **P2** 2건은 실 LLM 연동 시점 부채로 주석화

#### 알려진 한계 (출시 전 필수)
- mock 단계에서는 **규칙 미탐 = 전체 미탐** → 실 LLM 연동 전까지 상시 위기 버튼이 안전망
- 규칙 사전은 상담심리 전문가 리뷰 + 안전성 테스트셋 확장 필요
- redaction 이름 마스킹은 NER 없이 불완전(호칭 동반 휴리스틱만)

#### 현재 상태
- **Phase 2 안전 코어 완료.** 다음: 실제 LLM provider 구현 → moduleRouter/CBT → API+UI 채팅 연결

---

### 2026-06-02 (2) — Phase 1 스캐폴딩

#### 세션 목표
- Phase 1 정적 프로토타입 스캐폴딩 (Next.js + 6탭 UI + resources.json + 위기 안내)

#### 변경 파일
| 파일 | 변경 유형 | 요약 |
|------|----------|------|
| `package.json`·`tsconfig`·`next.config`·`tailwind`·`postcss` 등 | 추가 | Next.js 14.2 + TS + Tailwind 설정 |
| `lib/resources/{resources.json,types.ts,resourceRouter.ts}` | 추가 | 10개 상담기관 데이터 + 조회/필터/`getCrisisHotlines()` |
| `lib/safety/types.ts` | 추가 | 위험도 레벨 L0~L4 정의 |
| `lib/content/{tabs,scripts,recovery}.ts` | 추가 | 탭·대응 스크립트·안정화/감정 라벨 정적 콘텐츠 |
| `components/safety/{EmergencyButton,CrisisModal}.tsx` | 추가 | 상시 위기 안내 버튼/모달 |
| `components/{layout/BottomTabBar,resources/ResourceList,ui/Card}.tsx` | 추가 | 하단탭·기관 필터목록·공통 UI |
| `app/layout.tsx` + 6 `page.tsx` | 추가 | 홈/사건후회복/CBT/스크립트/상담기관/내기록 |

#### 결정 사항
- 스택 확정: **Next.js 14.2 + React 18 + Tailwind v3** (안정 버전), App Router
- 기관 정보는 `resources.json` 단일 출처 → 서버에서 읽어 props 전달 (하드코딩 0건)
- 위기 버튼은 `layout`에 상시 노출, 핵심 핫라인 109/1577-0199/112/119

#### 검증
- `npm run build` 통과: 9개 라우트 정적 생성, 타입체크 통과

#### 현재 상태
- **Phase 1 완료.** 다음: `npm run dev`로 동작 확인 → Phase 2(AI 대화) 착수

---

### 2026-06-02 (1) — 기획·문서 정비
- `docs/project-overview.md`(PLAN 요약) + agent-guide 3종 생성
- 결정: 스택 Next.js 풀스택+Supabase, 1차 범위 Phase 1~2, PLAN.md = SSOT
