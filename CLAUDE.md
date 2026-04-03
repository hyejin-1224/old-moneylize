# CLAUDE.md

<!--
=== 작성 가이드 ===
이 문서는 Claude Code가 코드 작성 시 "즉시 참고해야 할 규칙"을 정의한다.

[작성 원칙]
- 기획서/정책/API 문서에서 코드 레벨에 필요한 핵심만 추린다
- 상세 내용은 docs/ 문서를 참조하도록 하고, 여기서는 중복하지 않는다
- Claude Code가 판단에 헷갈릴 수 있는 부분(역할 분담, 금지 사항)은 명시적으로 쓴다
- 프로젝트 구조가 변경되면 반드시 이 문서를 먼저 업데이트한다

[섹션별 역할]
- 프로젝트 개요: 한줄 요약과 핵심 패턴
- 기술 스택: 사용 기술 목록
- 프로젝트 구조: 디렉토리 레이아웃
- 커밋/브랜치 규칙: 컨벤션 요약
- 코드 스타일: 공통/프론트/백엔드 규칙
- Agent 구현: ReAct 루프, 도구, system prompt 규칙
- 역할 분담: React/백엔드/LLM 책임 경계
- API: docs/API.md 참조 안내
- 금지 사항: 하면 안 되는 것 명시 리스트
-->

이 문서는 Monelyze 프로젝트에서 Claude Code가 따라야 할 규칙이다.

## 프로젝트 개요

LLM 기반 ReAct Agent 패턴을 적용한 개인용 가계부 웹 애플리케이션.
채팅으로 자연어 입력을 받아 Agent가 도구(Tool)를 호출하여 거래 관리·통계·리포트를 처리한다.
상세 기획은 `docs/expense-tracker-spec.md`, 리포지토리 정책은 `docs/REPOSITORY_POLICY.md`를 참고한다.

## 기술 스택

- Frontend: React (JavaScript), Vite
- Backend: Node.js, Express (ES Modules)
- LLM: @anthropic-ai/sdk, Claude Sonnet, Tool Use
- Storage: 서버 로컬 JSON 파일 (`server/data/data.json`)
- API 문서: swagger-jsdoc + swagger-ui-express (`/api-docs`)

## 프로젝트 구조

```
monelyze/
├── client/                  # React SPA
│   ├── src/
│   │   ├── components/      # 공통 UI 컴포넌트
│   │   ├── pages/           # 페이지 (채팅, 대시보드, 설정)
│   │   ├── api/             # 백엔드 API 호출 모듈
│   │   └── utils/           # 유틸리티 함수
│   └── package.json
├── server/                  # Node.js API 서버
│   ├── routes/
│   │   ├── chat.js          # POST /api/chat (Agent 진입점)
│   │   ├── dashboard.js     # GET /api/dashboard/:month
│   │   └── backup.js        # GET /api/export, POST /api/import
│   ├── services/
│   │   ├── agent.js         # ReAct Agent 루프
│   │   ├── tools.js         # LLM 도구 정의 (Tool Use 스키마)
│   │   ├── toolExecutor.js  # 도구 실행기 (switch → 실제 함수 호출)
│   │   ├── storage.js       # JSON 파일 읽기/쓰기, CRUD
│   │   └── stats.js         # 통계 계산 로직
│   ├── data/
│   │   └── data.json        # 거래 내역 저장 파일 (.gitignore 대상)
│   ├── app.js               # Express 앱 설정
│   ├── server.js            # 서버 진입점
│   └── package.json
├── docs/
│   ├── expense-tracker-spec.md
│   ├── API.md
│   └── REPOSITORY_POLICY.md
└── CLAUDE.md
```

## 커밋 규칙

Conventional Commits 형식을 반드시 따른다.

```
<type>(<scope>): <한글 설명>
```

- type: feat, fix, docs, style, refactor, chore, test
- scope: client, server, 또는 생략(프로젝트 전체)
- 제목은 한글, 50자 이내, 마침표 없음, 명령형
- 예시: `feat(server): ReAct Agent 루프 구현`

## 브랜치 규칙

- main에 직접 push 금지
- 작업 시 `feature/<scope>-<설명>` 브랜치 생성
- 예시: `feature/server-agent-loop`

## 코드 스타일

### 공통

- 들여쓰기: 스페이스 2칸
- 따옴표: 작은따옴표
- 세미콜론: 사용
- trailing comma: ES5
- 최대 줄 길이: 100자
- 변수/함수: camelCase
- 상수: UPPER_SNAKE_CASE
- console.log 커밋 금지
- 사용하지 않는 변수 금지

### Frontend (React)

- 함수형 컴포넌트 + Hooks만 사용 (클래스 컴포넌트 금지)
- 컴포넌트 파일: PascalCase.jsx (예: `ChatWindow.jsx`)
- 유틸/API 파일: camelCase.js (예: `chatApi.js`)
- default export 사용
- 상태 관리: useState, useContext 우선

### Backend (Node.js)

- ES Modules (`import/export`) 사용
- 파일명: camelCase.js
- REST 규칙 준수
- 환경 변수는 `.env` 사용, 하드코딩 금지
- 모든 라우트 핸들러는 try-catch로 감싼다
- 모든 라우트 핸들러에 JSDoc + Swagger 주석을 작성한다 (형식은 `docs/API.md` 참고)
- Swagger UI: `/api-docs`에 노출
- 응답 형식 통일:
  - 성공: `{ "success": true, "data": { ... } }`
  - 실패: `{ "success": false, "error": "메시지" }`

## Agent 구현 규칙

### ReAct 루프

- `server/services/agent.js`에 구현
- while 루프: LLM 호출 → tool_use면 도구 실행 → tool_result 전달 → 반복
- stop_reason이 `end_turn`이면 루프 종료, 텍스트 응답 반환
- 무한 루프 방지: 최대 반복 횟수 설정 (예: 10회)

### 도구 정의

- `server/services/tools.js`에 정의
- 각 도구의 `description`은 LLM이 도구 선택의 근거로 사용하므로 명확하게 작성
- 도구 목록: addTransaction, getTransactions, updateTransaction, deleteTransaction, getStats, generateReport
- 도구 스키마 상세는 `docs/API.md`의 "Agent 도구 정의" 섹션 참고

### 도구 실행기

- `server/services/toolExecutor.js`에 구현
- LLM의 tool_use 응답에서 name과 input을 받아 실제 함수를 호출
- switch문으로 도구 이름 → 실제 서비스 함수 매핑

### System Prompt

- Agent의 역할, 도구 사용 지침, 한국어 응답 규칙을 포함
- 날짜 파싱 규칙: "어제", "지난달" 등 상대 날짜를 현재 기준으로 변환하도록 지시
- 금액 파싱: 자연어 금액 표현("2만5천원")을 숫자(25000)로 변환하도록 지시

## 역할 분담

| 담당 | 역할 |
|------|------|
| React | 채팅 UI, 대시보드 차트 렌더링 |
| 백엔드 | Agent 루프 실행, 도구 실행, JSON 파일 읽기/쓰기, 통계 계산 |
| LLM | 의도 파악, 도구 호출 결정, 자연어 응답 생성, 페르소나 부여 |

숫자 계산(합계, 비율, 증감)은 반드시 백엔드에서 처리한다. LLM에 계산을 맡기지 않는다.

## 데이터 스키마

```json
{
  "id": "uuid",
  "date": "25/04/03",
  "type": "지출",
  "category": "식비",
  "amount": 25000,
  "memo": "치킨"
}
```

카테고리: 주거, 식비, 자기계발, 교통, 생활, 의료, 경조사, 기타

## API

- API 스펙: `docs/API.md` 참고
- 핵심 엔드포인트: `POST /api/chat` (Agent 루프 진입점)
- 대시보드: `GET /api/dashboard/:month` (직접 호출)
- 백업: `GET /api/export`, `POST /api/import` (직접 호출)
- 모든 라우트에 JSDoc + Swagger 주석 필수

## 금지 사항

- main 브랜치에 직접 커밋/push
- 클래스 컴포넌트 사용
- CommonJS (`require/module.exports`) 사용
- API 키, 비밀 값 코드에 하드코딩
- 통계 계산을 LLM에 위임
- `data.json`을 git에 커밋 (`server/data/data.json`은 .gitignore 대상)
- Agent 루프에 무한 반복 방지 없이 배포
