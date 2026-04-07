# Feature: AI 챗봇 (ReAct Agent)

> Phase 4 | 문서: `features/06-ai-chat.md`

## 개요

Claude API의 tool use를 활용한 ReAct 패턴 기반 AI 챗봇.
자연어로 거래 등록, 조회, 수정, 삭제, 통계 분석, 월간 리포트를 수행한다.

## 아키텍처

```
사용자 입력
    ↓
Express API (POST /api/v1/groups/:groupId/chat)
    ↓
ReAct Agent 루프
    ↓ (1) 메시지 + 도구 목록을 LLM에 전달
    ↓ (2) LLM이 tool_use 응답 → 백엔드가 도구 실행
    ↓ (3) tool_result를 LLM에 재전달
    ↓ (4) 2~3 반복 (LLM이 추가 도구 호출 시)
    ↓ (5) stop_reason: "end_turn" → 최종 텍스트 응답
    ↓
사용자에게 응답
```

## API 엔드포인트

| Method | Path | 설명 | Auth |
|--------|------|------|------|
| POST | `/api/v1/groups/:groupId/chat` | 챗 메시지 전송 (Agent 루프 진입) | ✓ |
| GET | `/api/v1/groups/:groupId/chat/history` | 챗 히스토리 | ✓ |

### POST /api/v1/groups/:groupId/chat

**Request Body**

```json
{
  "message": "어제 치킨 25000원 먹었어"
}
```

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "reply": "4/5 치킨 25,000원을 지출(식비)로 추가했습니다.",
    "toolsUsed": ["addTransaction"]
  }
}
```

---

## Agent 도구 정의 (Tool Use 스키마)

LLM에 전달하는 도구 스키마. `description`은 LLM이 도구 선택 근거로 사용하므로 명확하게 작성한다.

### addTransaction

```json
{
  "name": "addTransaction",
  "description": "새 거래 내역을 추가한다. 사용자 입력에서 날짜, 수입/지출 여부, 카테고리, 금액, 메모를 추출하여 저장한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "date": { "type": "string", "description": "날짜 (YYYY-MM-DD 형식)" },
      "type": { "type": "string", "enum": ["INCOME", "EXPENSE"], "description": "수입 또는 지출" },
      "categoryName": { "type": "string", "description": "카테고리명 (기본 카테고리 또는 그룹 커스텀 카테고리)" },
      "amount": { "type": "integer", "description": "금액 (원 단위 정수)" },
      "memo": { "type": "string", "description": "거래 내용 메모 (최대 100자)" }
    },
    "required": ["date", "type", "categoryName", "amount"]
  }
}
```

### getTransactions

```json
{
  "name": "getTransactions",
  "description": "거래 내역을 조회한다. 기간, 타입, 카테고리, 메모 키워드로 필터링 가능하다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "startDate": { "type": "string", "description": "조회 시작일 (YYYY-MM-DD)" },
      "endDate": { "type": "string", "description": "조회 종료일 (YYYY-MM-DD)" },
      "type": { "type": "string", "enum": ["INCOME", "EXPENSE"], "description": "수입/지출 필터" },
      "categoryName": { "type": "string", "description": "카테고리명 필터" },
      "keyword": { "type": "string", "description": "메모 검색 키워드" }
    }
  }
}
```

### updateTransaction

```json
{
  "name": "updateTransaction",
  "description": "기존 거래 내역을 수정한다. id로 대상을 지정하고, 변경할 필드만 전달한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "id": { "type": "string", "description": "수정할 거래의 UUID" },
      "date": { "type": "string", "description": "변경할 날짜 (YYYY-MM-DD)" },
      "type": { "type": "string", "enum": ["INCOME", "EXPENSE"] },
      "categoryName": { "type": "string", "description": "변경할 카테고리명" },
      "amount": { "type": "integer", "description": "변경할 금액" },
      "memo": { "type": "string", "description": "변경할 메모" }
    },
    "required": ["id"]
  }
}
```

### deleteTransaction

```json
{
  "name": "deleteTransaction",
  "description": "거래 내역을 삭제한다. id로 대상을 지정한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "id": { "type": "string", "description": "삭제할 거래의 UUID" }
    },
    "required": ["id"]
  }
}
```

### getStats

```json
{
  "name": "getStats",
  "description": "지정한 월의 통계를 계산한다. 수입/지출 합계, 카테고리별 지출 비율, 전월 대비 증감을 포함한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "year": { "type": "integer", "description": "연도" },
      "month": { "type": "integer", "description": "월 (1-12)" }
    },
    "required": ["year", "month"]
  }
}
```

### generateReport

```json
{
  "name": "generateReport",
  "description": "지정한 월의 통계 기반 분석 리포트를 생성한다. 소비 패턴을 분석하여 페르소나를 부여하고 총평을 작성한다. 이전에 getStats로 통계를 먼저 조회한 뒤 호출한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "year": { "type": "integer", "description": "리포트 대상 연도" },
      "month": { "type": "integer", "description": "리포트 대상 월" },
      "stats": { "type": "object", "description": "getStats에서 반환된 통계 데이터" }
    },
    "required": ["year", "month", "stats"]
  }
}
```

### createCategory

```json
{
  "name": "createCategory",
  "description": "새 커스텀 카테고리를 생성한다. 기본 카테고리에 없는 분류가 필요할 때 사용한다. (\"교육 카테고리 추가해줘\")",
  "input_schema": {
    "type": "object",
    "properties": {
      "name": { "type": "string", "description": "카테고리 이름" },
      "type": { "type": "string", "enum": ["INCOME", "EXPENSE"], "description": "수입 또는 지출 카테고리" },
      "icon": { "type": "string", "description": "카테고리 아이콘 이모지 (예: 📚)" }
    },
    "required": ["name", "type"]
  }
}
```

### getCategories

```json
{
  "name": "getCategories",
  "description": "사용 가능한 카테고리 목록을 조회한다. (\"카테고리 뭐 있어?\")",
  "input_schema": {
    "type": "object",
    "properties": {
      "type": { "type": "string", "enum": ["INCOME", "EXPENSE"], "description": "수입/지출 필터 (생략 시 전체)" }
    }
  }
}
```

### deleteCategory

```json
{
  "name": "deleteCategory",
  "description": "커스텀 카테고리를 삭제한다. 기본 카테고리나 거래에서 사용 중인 카테고리는 삭제할 수 없다. (\"교육 카테고리 삭제해줘\")",
  "input_schema": {
    "type": "object",
    "properties": {
      "name": { "type": "string", "description": "삭제할 카테고리 이름" },
      "type": { "type": "string", "enum": ["INCOME", "EXPENSE"], "description": "카테고리 타입 (생략 시 전체에서 검색)" }
    },
    "required": ["name"]
  }
}
```

### setBudget

```json
{
  "name": "setBudget",
  "description": "특정 월의 예산을 설정하거나 수정한다. categoryName 지정 시 해당 카테고리 예산, 미지정 시 전체 예산을 설정한다. (\"이번 달 식비 예산 50만원으로 설정해줘\")",
  "input_schema": {
    "type": "object",
    "properties": {
      "year": { "type": "integer", "description": "연도" },
      "month": { "type": "integer", "description": "월 (1-12)" },
      "categoryName": { "type": "string", "description": "카테고리명 (생략 시 전체 예산)" },
      "amount": { "type": "integer", "description": "예산 금액 (원 단위 정수)" }
    },
    "required": ["year", "month", "amount"]
  }
}
```

### getBudgetStatus

```json
{
  "name": "getBudgetStatus",
  "description": "지정한 월의 예산 대비 지출 현황을 조회한다. 전체 예산 소진율과 카테고리별 예산 vs 실제 지출을 반환한다. (\"예산 얼마나 남았어?\", \"식비 예산 괜찮아?\")",
  "input_schema": {
    "type": "object",
    "properties": {
      "year": { "type": "integer", "description": "연도" },
      "month": { "type": "integer", "description": "월 (1-12)" }
    },
    "required": ["year", "month"]
  }
}
```

---

## 비즈니스 규칙

### 입력

- 사용자는 자연어로 입력 (예: "어제 치킨 25000원")
- LLM이 의도 파악 → 날짜 파싱, 수입/지출 판단, 카테고리 분류, 금액 추출
- Agent가 addTransaction 도구를 호출하여 저장
- 분류 결과를 응답 메시지로 사용자에게 확인
- 과거 날짜에 거래 추가 가능

### 수정/삭제

- 자연어로 요청 (예: "어제 치킨 30000원으로 수정해줘", "어제 치킨 삭제해줘")
- Agent가 getTransactions로 대상 거래를 먼저 검색
- **동일 날짜에 같은 내용이 여러 건이면 목록을 응답하고 사용자가 채팅으로 선택**
- 선택된 거래에 대해 updateTransaction 또는 deleteTransaction 호출

### 카테고리 관리

- 카테고리 목록 조회: getCategories 호출
- 커스텀 카테고리 추가: createCategory 호출
- 카테고리 삭제: deleteCategory 호출 (기본 카테고리/사용 중인 카테고리는 불가, 안내 메시지 반환)

### 예산 관리

- 예산 설정: setBudget 호출 (카테고리별 또는 전체)
- 예산 현황: getBudgetStatus 호출
- 예산 분석 리포트: getBudgetStatus + getStats → generateReport 연쇄 호출

### 통계/리포트

- 자연어로 요청 (예: "이번 달 식비 얼마야?", "이번 달 리포트 만들어줘")
- **모든 숫자 계산은 백엔드에서 처리 (LLM에 위임하지 않음)**
- 리포트 요청 시 Agent가 getStats → generateReport를 연쇄 호출

### 일반 대화

- 가계부와 무관한 인사 등은 도구 호출 없이 텍스트만 응답

---

## 페르소나 리포트

월간 리포트 생성 시, 소비 패턴을 분석하여 LLM이 페르소나를 자동 부여한다.

### 페르소나 예시

| 페르소나 | 조건 (예시) |
|----------|------------|
| 🍽️ 식도락가 | 식비 비율이 전체 지출의 40% 이상 |
| 💰 절약왕 | 전월 대비 지출 20% 이상 감소 |
| 🚌 교통비 마스터 | 교통 비율이 전체 지출의 25% 이상 |
| 📚 자기투자형 | 자기계발 비율이 전체 지출의 15% 이상 |
| ⚖️ 균형잡힌 소비자 | 특정 카테고리 편중 없이 고르게 분배 |

### 리포트 구성

1. 페르소나 이름 + 이모지
2. 카테고리별 지출 비율
3. 전월 대비 주요 변화
4. 한줄 총평 (LLM 생성)

---

## 사용 시나리오

| 사용자 입력 | Agent 동작 |
|-------------|-----------|
| "어제 치킨 25000원" | addTransaction (EXPENSE, 25000, 식비, 어제, 치킨) |
| "이번 달 내역 보여줘" | getTransactions (이번 달 기간) |
| "어제 치킨 30000원으로 수정해줘" | getTransactions → updateTransaction |
| "어제 치킨 삭제해줘" | getTransactions → deleteTransaction |
| "이번 달 식비 얼마야?" | getStats → 자연어 해석 |
| "예산 괜찮아?" | getBudgetStatus → 현황 + 조언 |
| "예산 분석해줘" | getBudgetStatus + getStats → generateReport |
| "이번 달 예산 리포트" | getBudgetStatus + getStats → generateReport |
| "이번 달 리포트 만들어줘" | getStats → generateReport |
| "지난달이랑 비교해줘" | getStats x2 → 비교 분석 |
| "카테고리 뭐 있어?" | getCategories |
| "교육 카테고리 추가해줘" | createCategory (교육, EXPENSE) |
| "교육 카테고리 삭제해줘" | deleteCategory (교육) |
| "이번 달 식비 예산 50만원" | setBudget (식비, 500000) |
| "안녕" | 도구 없음 (텍스트만 응답) |

---

## 화면 구성

### 챗 UI

- 하단 입력창 (메인 네비게이션에 항상 노출)
- 메시지 버블 (사용자 / AI)
- AI 응답에 차트/테이블 인라인 렌더링
- 거래 등록 시 확인 카드 표시
- 리포트 응답 시 페르소나 카드 렌더링

### Agent 응답 렌더링 타입

| toolsUsed | 렌더링 |
|-----------|--------|
| addTransaction | 거래 확인 카드 (날짜, 카테고리, 금액) |
| getTransactions | 거래 목록 테이블 |
| getStats | 통계 요약 + 간단 차트 |
| generateReport | 페르소나 카드 + 분석 리포트 |
| 없음 | 텍스트 버블만 |

## Acceptance Criteria

- [ ] 자연어 거래 등록: 금액, 카테고리, 날짜 파싱 정상 동작
- [ ] 모호한 입력 시 확인 질문 ("식비로 등록할까요?")
- [ ] 동일 조건 거래 복수 건 시 선택 목록 응답
- [ ] 수정/삭제 시 getTransactions → update/delete 연쇄 호출
- [ ] 리포트 시 getStats → generateReport 연쇄 호출
- [ ] 숫자 계산은 백엔드에서 처리 (LLM 계산 금지)
- [ ] 페르소나 리포트 정상 생성
- [ ] tool use 실패 시 사용자에게 오류 안내
- [ ] 챗 히스토리 유지 (최근 N개 메시지)
- [ ] 스트리밍 응답 지원 (SSE)
