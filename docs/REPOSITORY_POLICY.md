# Monelyze 리포지토리 정책

## 브랜치 전략

- 기본 브랜치: `main` (항상 동작하는 상태 유지)
- 작업 브랜치: `feature/` 접두사 사용
- 작업 완료 후 PR을 통해 main에 머지
- 머지 후 feature 브랜치 삭제

### 브랜치 네이밍

```
feature/<scope>-<설명>

예시:
feature/server-auth-jwt
feature/server-agent-loop
feature/server-tool-executor
feature/client-chat-ui
feature/client-dashboard-page
feature/docs-api-spec
```

### PR 규칙

- PR 제목: Conventional Commit 형식과 동일
- PR 본문: 변경 사항 요약, 테스트 방법
- main 직접 push 금지

---

## 커밋 컨벤션

Conventional Commits 형식을 따른다.

### 형식

```
<type>(<scope>): <description>

예시:
feat(server): JWT 인증 미들웨어 구현
feat(server): ReAct Agent 루프 구현
feat(server): addTransaction 도구 실행기 추가
feat(client): 채팅 UI 컴포넌트 구현
fix(server): Agent 루프 무한 반복 방지 로직 추가
docs: API.md Agent 도구 정의 업데이트
chore: prisma 의존성 추가
```

### 타입

| 타입 | 용도 |
|------|------|
| feat | 새로운 기능 추가 |
| fix | 버그 수정 |
| docs | 문서 변경 |
| style | 코드 포맷팅 (동작 변경 없음) |
| refactor | 리팩토링 (기능 변경 없음) |
| chore | 빌드, 설정, 의존성 등 기타 작업 |
| test | 테스트 추가/수정 |

### 스코프

| 스코프 | 대상 |
|--------|------|
| client | packages/client (React) |
| server | packages/server (Express) |
| prisma | Prisma 스키마, 마이그레이션 |
| 생략 | 프로젝트 전체에 해당하는 경우 |

### 작성 규칙

- 제목은 한글로 작성, 50자 이내
- 제목 끝에 마침표 없음
- 명령형으로 작성 (예: "추가", "수정", "제거")
- 본문은 선택 사항, 필요 시 "왜"를 설명

---

## 코드 스타일

### 공통

- 들여쓰기: 스페이스 2칸
- 따옴표: 작은따옴표 (`'`)
- 세미콜론: 사용
- 줄 끝 쉼표: ES5 방식 (trailing comma)
- 최대 줄 길이: 100자
- 파일 끝 빈 줄: 1줄
- 변수/함수: camelCase
- 상수: UPPER_SNAKE_CASE
- 사용하지 않는 변수: 금지
- console.log: 개발 중에만 허용, 커밋 시 제거

### Frontend (React + TypeScript)

- 컴포넌트: PascalCase 파일명 (`ChatWindow.tsx`, `Dashboard.tsx`)
- 컴포넌트: 함수형 컴포넌트 + Hooks
- 컴포넌트 export: default export
- 유틸/API 모듈: camelCase 파일명 (`chatApi.ts`, `formatDate.ts`)
- 확장자: `.tsx` (JSX 포함), `.ts` (순수 로직)
- 상태 관리: React 내장 (useState, useContext) 우선, 필요 시 확장
- API 호출: `packages/client/src/api/` 디렉토리에 모듈별로 분리

### Backend (Node.js / Express + TypeScript)

- 파일명: camelCase (`agent.ts`, `toolExecutor.ts`, `storage.ts`)
- 모듈: ES Modules (`import/export`)
- 라우트: REST 규칙 준수, 복수형 리소스명
- 에러 처리: try-catch, 일관된 에러 응답 형식
- 응답 형식: `{ success: boolean, data?: T, error?: string }`
- 환경 변수: `.env` 파일, 하드코딩 금지
- 모든 라우트 핸들러에 JSDoc + Swagger 주석 작성 (규칙은 ARCHITECTURE.md 참고)

---

## 디렉토리 규칙

| 대상 | 위치 |
|------|------|
| 새 페이지 | `packages/client/src/pages/` |
| 공통 컴포넌트 | `packages/client/src/components/` |
| API 호출 모듈 | `packages/client/src/api/` |
| API 라우트 | `packages/server/src/routes/` |
| 비즈니스 로직 | `packages/server/src/services/` |
| 미들웨어 | `packages/server/src/middlewares/` |
| Agent 루프 | `packages/server/src/services/agent.ts` |
| Agent 도구 정의 | `packages/server/src/services/tools.ts` |
| Agent 도구 실행기 | `packages/server/src/services/toolExecutor.ts` |
| Prisma 스키마 | `packages/server/prisma/schema.prisma` |

---

## 도구 설정

### .prettierrc

```json
{
  "singleQuote": true,
  "semi": true,
  "trailingComma": "es5",
  "tabWidth": 2,
  "printWidth": 100,
  "endOfLine": "lf"
}
```

ESLint + Prettier 설정은 프로젝트 루트에 배치하고, packages에서 상속한다.
