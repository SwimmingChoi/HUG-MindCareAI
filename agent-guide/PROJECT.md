---
name: project
description: HUG 프로젝트 핵심 요약. 프로젝트 구조와 기술 스택 파악용.
last-updated: 2026-06-02
---

# 프로젝트 개요

> 보험사 고객응대 직군(보험설계사·보상 담당·콜센터 등)을 위한 **AI 감정노동 회복 코치**.
> 진단·치료가 아닌 **비의료적 정신건강 지원 도구**로, 사건 후 회복·CBT 사고정리·상담기관 안전 라우팅을 돕는다.

---

## TL;DR

| 항목 | 내용 |
|------|------|
| **프로젝트** | HUG (Hanwha Understanding & Guidance) |
| **목적** | 고객응대 사건 후 3~5분 내 감정 안정화 + CBT 사고정리 + 문제고객 대응 스크립트 + 상담기관 안전 라우팅 + 개인정보 보호 |
| **기술 스택** | Next.js 풀스택(App Router + API Routes) + Supabase(Postgres) + LLM provider abstraction |
| **MVP 기능** | [Phase 1] 6탭 UI·resources.json·정적 플로우·위기 버튼 / [Phase 2] LLM·위험도 분류(L0~L4)·모듈 라우터·CBT 생성·응급 라우팅 |
| **작업 관리** | [TODO: 도구 선정 후 링크 추가] |
| **1차 범위** | Phase 1 ~ Phase 2 |

---

## 프로젝트 구조

> 기획 기준 목표 구조 (PLAN §16.2). 실제 스캐폴딩은 Phase 1에서 생성 예정.

```text
HUG/
├── PLAN.md                  # 기획 단일 출처(SSOT)
├── docs/
│   └── project-overview.md  # PLAN 요약 개요 ✅
├── agent-guide/             # GUIDE·PROJECT·SESSION
├── app/                     # ✅ layout.tsx + page.tsx, incident/ cbt/ scripts/ resources/ records/
├── components/              # ✅ layout/ safety/ resources/ ui/
├── lib/
│   ├── content/             # ✅ tabs.ts · scripts.ts · recovery.ts (정적 콘텐츠)
│   ├── resources/           # ✅ resources.json · resourceRouter.ts · types.ts
│   ├── safety/              # ✅ types.ts  ⬜ riskRules.ts · crisisResponses.ts
│   ├── ai/                  # ⬜ prompts.ts · riskClassifier.ts · moduleRouter.ts
│   └── privacy/             # ⬜ redaction.ts
├── server/                  # ⬜ api/ · db/
└── tests/                   # ⬜ safety/ · unit/ · e2e/
```

---

## 기술 스택

| 영역 | 기술 |
|------|------|
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS |
| **Backend** | Next.js API Routes |
| **Database** | Supabase (PostgreSQL) |
| **Auth** | 익명 로그인 + 조직 코드 또는 이메일 로그인 |
| **LLM** | provider abstraction (OpenAI · Anthropic 교체 가능) |
| **Hosting** | Vercel + Supabase |
| **Analytics** | 개인정보 비식별 이벤트만 수집 |

---

## 핵심 파일

> ✅ = Phase 1 구현 완료, ⬜ = Phase 2 이후 예정

| 파일 | 역할 | 상태 |
|------|------|:---:|
| `lib/resources/resources.json` | 상담기관 정보 단일 출처 (하드코딩 금지) | ✅ |
| `lib/resources/resourceRouter.ts` | 리소스 조회/필터, `getCrisisHotlines()` | ✅ |
| `lib/safety/types.ts` | 위험도 레벨(L0~L4) 정의 | ✅ |
| `lib/content/{tabs,scripts,recovery}.ts` | 탭/스크립트/안정화 정적 콘텐츠 | ✅ |
| `components/safety/EmergencyButton.tsx` · `CrisisModal.tsx` | 상시 위기 안내 버튼/모달 | ✅ |
| `app/layout.tsx` + 6탭 `app/*/page.tsx` | 레이아웃·하단탭·정적 화면 | ✅ |
| `lib/safety/riskRules.ts` | 규칙 기반 위험 키워드 검사 | ⬜ |
| `lib/ai/riskClassifier.ts` · `moduleRouter.ts` | LLM 위험도 분류 / 모듈 라우팅 | ⬜ |
| `lib/safety/crisisResponses.ts` | L3/L4 응급 메시지 템플릿 | ⬜ |
| `lib/privacy/redaction.ts` | 고객명·전화·계약번호 비식별 마스킹 | ⬜ |

---

## 빠른 시작

```bash
npm install      # 의존성 설치
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드 + 타입체크
npm run typecheck # 타입체크만
```

---

## 상세 참조

| 문서 | 내용 |
|------|------|
| [SESSION.md](SESSION.md) | 현재 상태, 세션 로그 |
| [GUIDE.md](GUIDE.md) | 작업 원칙, 안전 최우선 원칙, 용어 |
| [../PLAN.md](../PLAN.md) | 기획 단일 출처(SSOT) |
| [../docs/project-overview.md](../docs/project-overview.md) | 실행용 요약 개요 |
