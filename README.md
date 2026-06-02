# HUG — Hanwha Understanding & Guidance

> 보험사 고객응대 직군(보험설계사·보상 담당·콜센터 등)을 위한 **AI 감정노동 회복 코치**.
> 진단·치료가 아닌 **비의료적 정신건강 지원 도구**로, 사건 후 회복·CBT 사고정리·상담기관 안전 라우팅을 돕습니다.

---

## ⚠️ 안전 고지

- 이 서비스는 **의료 서비스가 아니며 진단·치료를 제공하지 않습니다.**
- 자살·자해·타해 등 **고위험(L3) / 응급(L4)** 신호가 감지되면 AI 상담을 멈추고 공공 상담기관·응급기관으로 안내합니다.
- 개인 상담 내용은 회사·관리자에게 제공되지 않으며, 비식별·집계 통계만 다룹니다.

> **위기 상황 시**: 자살예방 **109** · 정신건강 위기상담 **1577-0199** · 경찰 **112** · 소방/구급 **119**

---

## 주요 기능

- **사건 후 5분 회복** — 감정·신체 반응 정리 + 90초 안정화 루틴
- **CBT 사고기록지** — 자동사고를 균형 잡힌 생각으로 재구성
- **문제고객 대응 스크립트** — 상황별 정중한 대응 문장
- **상담기관 안내** — 상황별 공공 상담기관 라우팅 (`resources.json` 단일 출처)
- **위험도 분류(L0~L4)** — 규칙기반 + LLM 결합으로 위기 신호 감지 및 안전 라우팅

---

## 기술 스택

| 영역 | 기술 |
|------|------|
| Frontend / Backend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| LLM | provider abstraction (OpenAI-호환 / 자체호스팅 vLLM·Ollama) |
| 검증 | Vitest |

---

## 시작하기

```bash
npm install      # 의존성 설치
npm run dev      # 개발 서버 (http://localhost:3000)
npm run build    # 프로덕션 빌드 + 타입체크
npm test         # 테스트 실행
```

---

## LLM 설정 (선택)

기본값은 `mock`(항상 L0 반환)이라 LLM 없이도 규칙기반 분류가 동작합니다.
실제 LLM을 쓰려면 `.env.example`을 복사해 `.env`로 설정하세요.

```bash
cp .env.example .env
```

```env
LLM_PROVIDER=open
OPEN_LLM_BASE_URL=<OpenAI-호환 엔드포인트>   # 자체호스팅 vLLM / Ollama
OPEN_LLM_MODEL=<모델명>
OPEN_LLM_API_KEY=not-needed
```

- **자체호스팅(loopback/사설망)** 은 원문으로 분류하고, **외부 엔드포인트**는 전송 전 PII를 자동 마스킹합니다.
- 자세한 vLLM 연동은 [`docs/VLLM_API_GUIDE.md`](docs/VLLM_API_GUIDE.md) 참고.

### 안전 평가

실제 모델을 띄운 뒤 위기 신호 분류 정확도(미탐 여부)를 평가합니다.

```bash
LLM_PROVIDER=open OPEN_LLM_BASE_URL=... OPEN_LLM_MODEL=... npm run eval:llm
```

---

## 프로젝트 구조

```text
app/             # 6탭 화면 (홈/사건후회복/CBT/스크립트/상담기관/내기록)
components/      # layout · safety · resources · ui
lib/
├─ content/      # 정적 콘텐츠 (탭·스크립트·회복 루틴)
├─ resources/    # 상담기관 데이터(resources.json) + 라우터
├─ safety/       # 위험도 타입·규칙(riskRules)·응급 메시지(crisisResponses)
├─ ai/           # LLM provider 추상화·분류기(riskClassifier)·프롬프트
└─ privacy/      # PII 비식별 마스킹(redaction)
tests/           # 안전성 단위 테스트 + LLM 평가
docs/            # 기획(PLAN) · 개요 · vLLM 가이드
agent-guide/     # 프로젝트/세션 문서
```

---

## 안전 아키텍처

위험도는 **규칙기반과 LLM 분류를 함께** 사용하고, 둘 중 **더 높은 위험도를 채택**합니다(`max(rule, llm)`).

- 규칙기반(`lib/safety/riskRules.ts`)은 결정론적이며, LLM이 실패/타임아웃해도 **위험도를 절대 낮추지 않는** 안전 하한선입니다.
- LLM은 분류기로만 동작하며 상담 텍스트를 생성하지 않습니다. 출력은 스키마로 검증합니다.
- 상담기관 전화번호·기관명은 코드에 하드코딩하지 않고 `lib/resources/resources.json`에서만 읽습니다.

> 자세한 작업 원칙·안전 최우선 원칙은 [`agent-guide/GUIDE.md`](agent-guide/GUIDE.md) 참고.

---

## 문서

| 문서 | 내용 |
|------|------|
| [`PLAN.md`](PLAN.md) | 기획 단일 출처(SSOT) |
| [`docs/project-overview.md`](docs/project-overview.md) | 실행용 요약 개요 |
| [`docs/VLLM_API_GUIDE.md`](docs/VLLM_API_GUIDE.md) | vLLM LLM API 연동 가이드 |
| [`agent-guide/`](agent-guide/) | 작업 원칙·프로젝트 구조·세션 상태 |

---

> 출시 전 필수: 기관 전화번호 최신성 검증, 법무/노무 검토, 상담심리 전문가 리뷰, 안전성 테스트셋 통과.
