# Monelyze 리포지토리 정책

<!--
=== 작성 가이드 ===
이 문서는 리포지토리 운영의 "규칙"을 정의하는 정책 문서다.

[작성 원칙]
- 브랜치 전략, 커밋 컨벤션, 코드 스타일은 프로젝트 전체가 따르는 공통 규칙이다
- 예시를 반드시 포함하여 모호함을 제거한다
- 코드 스타일은 ESLint/Prettier 설정과 일치해야 한다
- 변경 시 CLAUDE.md에도 동일하게 반영한다

[섹션별 역할]
- 브랜치 전략: 브랜치 네이밍, PR 규칙
- 커밋 컨벤션: Conventional Commit 형식, 타입, 스코프
- 코드 스타일: 공통/프론트엔드/백엔드 각각의 코딩 규칙
- 디렉토리 규칙: 파일 배치 기준
- 도구 설정: ESLint, Prettier 설정
-->

## 브랜치 전략

- 기본 브랜치: `main` (항상 동작하는 상태 유지)
- 작업 브랜치: `feature/` 접두사 사용
- 작업 완료 후 PR을 통해 main에 머지
- 머지 후 feature 브랜치 삭제

### 브랜치 네이밍

```
feature/<scope>-<설명>

예시:
feature/server-agent-loop
feature/server-tool-executor
feature/client-chat-ui
feature/client-dashboard-page
feature/server-export-import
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
feat(server): ReAct Agent 루프 구현
feat(server): addTransaction 도구 실행기 추가
feat(client): 채팅 UI 컴포넌트 구현
fix(server): Agent 루프 무한 반복 방지 로직 추가
docs: API.md Agent 도구 정의 업데이트
chore: @anthropic-ai/sdk 의존성 추가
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
| client | 프론트엔드 (React) |
| server | 백엔드 (Node.js, Agent) |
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

### Frontend (React)

- 컴포넌트: PascalCase 파일명 (`ChatWindow.jsx`, `Dashboard.jsx`)
- 컴포넌트: 함수형 컴포넌트 + Hooks (클래스 컴포넌트 사용하지 않음)
- 컴포넌트 export: default export 사용
- 유틸/API 모듈: camelCase 파일명 (`chatApi.js`, `formatDate.js`)
- JSX 확장자: `.jsx` 사용 (순수 JS는 `.js`)
- 스타일링: TBD
- 상태 관리: React 내장 (useState, useContext) 우선, 필요 시 확장
- API 호출: `client/src/api/` 디렉토리에 모듈별로 분리

```jsx
// 컴포넌트 예시
import { useState } from 'react';

const ChatInput = () => {
  const [message, setMessage] = useState('');

  const handleSend = async () => {
    // POST /api/chat 호출
  };

  return (
    <div>
      <input value={message} onChange={(e) => setMessage(e.target.value)} />
      <button onClick={handleSend}>전송</button>
    </div>
  );
};

export default ChatInput;
```

### Backend (Node.js / Express)

- 파일명: camelCase (`agent.js`, `toolExecutor.js`, `storage.js`)
- 모듈: ES Modules (`import/export`) 사용
- 라우트: REST 규칙 준수, 복수형 리소스명
- 에러 처리: try-catch로 감싸고, 일관된 에러 응답 형식 사용
- 응답 형식: JSON, `{ success, data, error }` 구조 통일
- 환경 변수: `.env` 파일 사용, 코드에 직접 값 하드코딩 금지
- 모든 라우트 핸들러에 JSDoc + Swagger 주석 작성 (형식은 `docs/API.md` 참고)
- Swagger UI: `swagger-jsdoc` + `swagger-ui-express`로 `/api-docs`에 노출

```javascript
// Agent 루프 - 핵심 패턴
const runAgent = async (userMessage) => {
  const messages = [{ role: 'user', content: userMessage }];

  while (true) {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools,
      messages,
    });

    if (response.stop_reason === 'end_turn') {
      return extractTextResponse(response);
    }

    if (response.stop_reason === 'tool_use') {
      messages.push({ role: 'assistant', content: response.content });
      const toolResults = await executeTools(response.content);
      messages.push({ role: 'user', content: toolResults });
    }
  }
};
```

---

## 디렉토리 규칙

- 새 페이지 추가: `client/src/pages/`
- 새 공통 컴포넌트 추가: `client/src/components/`
- 새 API 라우트 추가: `server/routes/`
- 새 비즈니스 로직 추가: `server/services/`
- Agent 도구 정의: `server/services/tools.js`
- Agent 도구 실행기: `server/services/toolExecutor.js`
- Agent 루프: `server/services/agent.js`
- 설정 파일: 프로젝트 루트 또는 각 디렉토리 루트

---

## 도구 설정

### ESLint + Prettier

프로젝트 초기 세팅 시 아래 설정 파일을 루트에 생성한다.

- `.eslintrc.json` — 코드 품질 검사
- `.prettierrc` — 코드 포맷팅
- client/server 각각의 `package.json`에 lint 스크립트 추가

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

---

## 참고

- 이 정책은 프로젝트 진행에 따라 업데이트한다.
- Claude Code 사용 시 CLAUDE.md에 이 정책을 반영한다.
