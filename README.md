# Monelyze

ReAct Agent 기반 자연어 가계부

## 핵심 기능

- **자연어 채팅** — "어제 치킨 25000원"만 입력하면 Agent가 수입/지출 판단, 카테고리 분류, 저장까지 자동 처리
- **월별 대시보드** — 수입/지출 요약, 카테고리별 비율 차트
- **일별/월별 내역 조회** — 채팅으로 자연어 조회, 수정, 삭제
- **월간 분석 리포트** — 소비 패턴 기반 페르소나 부여 및 자연어 총평
- **데이터 백업/복원** — JSON 내보내기·가져오기

## 기술 스택

| 구분 | 기술 |
|------|------|
| Frontend | React, JavaScript, Vite |
| Backend | Node.js, Express |
| LLM | @anthropic-ai/sdk (Claude, Tool Use) |
| Agent 패턴 | ReAct (Reasoning + Acting) |
| Storage | JSON 파일 (로컬 파일 시스템) |
| API 문서 | swagger-jsdoc, swagger-ui-express |

## 프로젝트 구조

```
monelyze/
├── client/                  # Frontend (React)
│   ├── public/
│   ├── src/
│   │   ├── components/      # UI 컴포넌트
│   │   ├── pages/           # 페이지 (채팅, 대시보드, 설정)
│   │   ├── api/             # 백엔드 API 호출
│   │   ├── utils/           # 유틸리티 함수
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/                  # Backend (Node.js)
│   ├── routes/
│   │   ├── chat.js          # POST /api/chat (Agent 진입점)
│   │   ├── dashboard.js     # 대시보드 데이터
│   │   └── backup.js        # 내보내기/가져오기
│   ├── services/
│   │   ├── agent.js         # ReAct Agent 루프
│   │   ├── tools.js         # LLM 도구 정의
│   │   ├── toolExecutor.js  # 도구 실행기
│   │   ├── storage.js       # JSON 파일 CRUD
│   │   └── stats.js         # 통계 계산
│   ├── data/
│   │   └── data.json        # 거래 내역 저장
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── docs/
│   ├── expense-tracker-spec.md
│   ├── API.md
│   └── REPOSITORY_POLICY.md
├── CLAUDE.md
└── README.md
```

## 시작하기

### 사전 요구 사항

- Node.js 18+
- npm
- Anthropic API Key

### 설치

```bash
git clone https://github.com/<username>/monelyze.git
cd monelyze

# 백엔드
cd server
npm install
cp .env.example .env  # ANTHROPIC_API_KEY 설정

# 프론트엔드
cd ../client
npm install
```

### 실행

```bash
# 백엔드 (터미널 1)
cd server
npm run dev

# 프론트엔드 (터미널 2)
cd client
npm run dev
```

### API 문서

서버 실행 후 `http://localhost:3000/api-docs`에서 Swagger UI 확인

## 아키텍처

```
React (채팅 UI)
  ↕ POST /api/chat
Node.js 서버
  ├── ReAct Agent 루프
  │   ├── LLM 호출 (도구 목록 전달)
  │   ├── tool_use 파싱 → 도구 실행
  │   └── tool_result → LLM 재호출 (반복)
  ├── data.json (거래 내역)
  └── 통계 계산
```

## 라이선스

MIT
