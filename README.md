# Monelyze

ReAct Agent 기반 자연어 가계부 — 다중 사용자, 그룹 가계부 지원

## 핵심 기능

- **자연어 채팅** — "어제 치킨 25000원"만 입력하면 Agent가 수입/지출 판단, 카테고리 분류, 저장까지 자동 처리
- **그룹 가계부** — 여러 사용자가 하나의 가계부를 공유
- **월별 대시보드** — 수입/지출 요약, 카테고리별 비율 차트, 멤버별 지출 비교
- **예산 관리** — 월별/카테고리별 예산 설정, 초과 시 시각적 경고
- **페르소나 리포트** — 소비 패턴 분석 기반 월간 리포트 자동 생성
- **데이터 백업/복원** — JSON 내보내기·가져오기

## 기술 스택

| 구분 | 기술 |
|------|------|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma |
| LLM | @anthropic-ai/sdk (Claude, Tool Use) |
| Agent 패턴 | ReAct (Reasoning + Acting) |
| 인프라 | Docker Compose |
| API 문서 | swagger-jsdoc, swagger-ui-express |

## 프로젝트 구조

```
monelyze/
├── packages/
│   ├── server/                # Backend (Express + TypeScript)
│   │   ├── src/
│   │   │   ├── routes/        # API 라우트
│   │   │   ├── controllers/
│   │   │   ├── services/      # 비즈니스 로직, Agent, 도구
│   │   │   ├── middlewares/   # JWT 인증 등
│   │   │   └── app.ts
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   └── package.json
│   └── client/                # Frontend (React + TypeScript)
│       ├── src/
│       │   ├── pages/         # 채팅, 대시보드, 설정
│       │   ├── components/
│       │   ├── hooks/
│       │   ├── api/           # 백엔드 API 호출
│       │   └── App.tsx
│       └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── MILESTONES.md
│   ├── REPOSITORY_POLICY.md
│   └── features/
│       ├── 01-auth.md
│       ├── 02-transaction.md
│       ├── 03-category.md
│       ├── 04-budget.md
│       ├── 05-statistics.md
│       └── 06-ai-chat.md
├── docker-compose.yml
├── CLAUDE.md
├── README.md
└── package.json               # workspace root
```

## 시작하기

### 사전 요구 사항

- Node.js 18+
- Docker & Docker Compose
- Anthropic API Key

### 설치 및 실행

```bash
git clone https://github.com/<username>/monelyze.git
cd monelyze

# 환경 변수 설정
cp packages/server/.env.example packages/server/.env
# .env에 ANTHROPIC_API_KEY, DATABASE_URL 설정

# Docker Compose로 실행 (PostgreSQL + 앱)
docker compose up -d

# 또는 로컬 개발
npm install
npm run dev
```

### API 문서

서버 실행 후 `http://localhost:3000/api-docs`에서 Swagger UI 확인

## 아키텍처

```
React (채팅 UI + 대시보드)
  ↕ REST API (/api/v1/...)
Express 서버
  ├── JWT 인증
  ├── ReAct Agent 루프
  │   ├── LLM 호출 (도구 목록 전달)
  │   ├── tool_use 파싱 → 도구 실행
  │   └── tool_result → LLM 재호출 (반복)
  └── PostgreSQL (Prisma ORM)
```

## 문서

| 문서 | 설명 |
|------|------|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | 시스템 구조, 데이터 모델, 컨벤션 |
| [MILESTONES.md](docs/MILESTONES.md) | Phase별 작업 목록 및 진행 상태 |
| [REPOSITORY_POLICY.md](docs/REPOSITORY_POLICY.md) | 브랜치 전략, 커밋 컨벤션, 코드 스타일 |

## 라이선스

MIT
