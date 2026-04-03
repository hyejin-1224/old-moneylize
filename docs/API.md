# Monelyze API 스펙

<!--
=== 작성 가이드 ===
이 문서는 API의 "어떻게 호출하고 무엇을 받는가"를 정의하는 스펙 문서다.

[작성 원칙]
- 각 엔드포인트마다 Method, URL, 요청, 응답을 빠짐없이 기술한다
- 요청/응답 예시는 실제 동작하는 JSON으로 작성한다
- Agent 도구(Tool) 정의는 LLM에게 전달하는 스펙이므로 description을 명확하게 쓴다
- Swagger 주석 규칙은 이 문서 하단에 정의하고, 실제 코드에서 이를 따른다
- 엔드포인트 추가/변경 시 CLAUDE.md의 API 섹션도 함께 업데이트한다

[섹션별 역할]
- 엔드포인트 목록: 전체 API 한눈에 보기
- 공통 응답 형식: 성공/실패 JSON 구조
- 채팅 API: Agent 루프의 진입점 (핵심)
- Agent 도구 정의: LLM에 전달하는 도구 스키마
- 대시보드/백업 API: 채팅 외 직접 호출 엔드포인트
- Swagger 규칙: 코드 주석 작성 기준
-->

Base URL: `/api`

## 엔드포인트 목록

| Method | Endpoint | 설명 | 호출 주체 |
|--------|----------|------|-----------|
| POST | /api/chat | 자연어 채팅 (Agent 루프 진입) | React 채팅 UI |
| GET | /api/dashboard/:month | 대시보드 데이터 조회 | React 대시보드 |
| GET | /api/export | JSON 내보내기 | React 설정 |
| POST | /api/import | JSON 가져오기 | React 설정 |

---

## 공통 응답 형식

### 성공

```json
{
  "success": true,
  "data": { ... }
}
```

### 실패

```json
{
  "success": false,
  "error": "에러 메시지"
}
```

---

## 채팅 API (Agent 진입점)

### POST /api/chat

사용자의 자연어 메시지를 받아 ReAct Agent 루프를 실행하고 최종 응답을 반환한다.
모든 거래 관련 작업(추가, 조회, 수정, 삭제, 통계, 리포트)은 이 단일 엔드포인트를 통해 처리된다.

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
    "reply": "4/2 치킨 25,000원을 지출(식비)로 추가했습니다.",
    "toolsUsed": ["addTransaction"]
  }
}
```

**Agent 내부 동작 흐름**

```
1. message를 LLM에 전달 (도구 목록 포함)
2. LLM이 tool_use 응답 → 백엔드가 해당 도구 실행
3. tool_result를 LLM에 재전달
4. 2~3 반복 (LLM이 추가 도구 호출 시)
5. LLM이 stop_reason: "end_turn" → 최종 텍스트 응답 반환
```

**다양한 입력 예시**

| 사용자 입력 | Agent가 호출하는 도구 |
|------------|---------------------|
| "어제 치킨 25000원" | addTransaction |
| "이번 달 내역 보여줘" | getTransactions |
| "어제 치킨 30000원으로 수정해줘" | getTransactions → updateTransaction |
| "어제 치킨 삭제해줘" | getTransactions → deleteTransaction |
| "이번 달 식비 얼마야?" | getStats |
| "이번 달 리포트 만들어줘" | getStats → generateReport |
| "안녕" | 도구 없음 (텍스트만 응답) |

---

## Agent 도구 정의

LLM에 전달하는 Tool Use 스키마. 각 도구의 `description`은 LLM이 도구 선택의 근거로 사용하므로 명확하게 작성한다.

### addTransaction

거래 내역을 추가한다.

```json
{
  "name": "addTransaction",
  "description": "새 거래 내역을 추가한다. 사용자 입력에서 날짜, 수입/지출 여부, 카테고리, 금액, 메모를 추출하여 저장한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "date": { "type": "string", "description": "날짜 (YY/MM/DD 형식)" },
      "type": { "type": "string", "enum": ["수입", "지출"], "description": "수입 또는 지출" },
      "category": { "type": "string", "enum": ["주거", "식비", "자기계발", "교통", "생활", "의료", "경조사", "기타"] },
      "amount": { "type": "number", "description": "금액 (원 단위 정수)" },
      "memo": { "type": "string", "description": "거래 내용 메모 (최대 100자)" }
    },
    "required": ["date", "type", "category", "amount"]
  }
}
```

### getTransactions

거래 내역을 조회한다.

```json
{
  "name": "getTransactions",
  "description": "거래 내역을 조회한다. month로 월별 필터링, type으로 수입/지출 필터링이 가능하다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "month": { "type": "string", "description": "조회할 월 (YY/MM 형식). 생략 시 전체 조회" },
      "type": { "type": "string", "enum": ["수입", "지출"], "description": "수입 또는 지출 필터. 생략 시 전체" }
    }
  }
}
```

### updateTransaction

기존 거래 내역을 수정한다.

```json
{
  "name": "updateTransaction",
  "description": "기존 거래 내역을 수정한다. id로 대상을 지정하고, 변경할 필드만 전달한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "id": { "type": "string", "description": "수정할 거래의 UUID" },
      "date": { "type": "string", "description": "변경할 날짜 (YY/MM/DD)" },
      "type": { "type": "string", "enum": ["수입", "지출"] },
      "category": { "type": "string", "enum": ["주거", "식비", "자기계발", "교통", "생활", "의료", "경조사", "기타"] },
      "amount": { "type": "number", "description": "변경할 금액" },
      "memo": { "type": "string", "description": "변경할 메모" }
    },
    "required": ["id"]
  }
}
```

### deleteTransaction

거래 내역을 삭제한다.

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

월별 통계를 계산하여 반환한다.

```json
{
  "name": "getStats",
  "description": "지정한 월의 통계를 계산한다. 수입/지출 합계, 카테고리별 지출 비율, 전월 대비 증감을 포함한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "month": { "type": "string", "description": "조회할 월 (YY/MM 형식)" }
    },
    "required": ["month"]
  }
}
```

### generateReport

월간 분석 리포트 데이터를 생성한다.

```json
{
  "name": "generateReport",
  "description": "지정한 월의 통계 기반 분석 리포트 데이터를 생성한다. 이전에 getStats로 통계를 먼저 조회한 뒤 호출한다.",
  "input_schema": {
    "type": "object",
    "properties": {
      "month": { "type": "string", "description": "리포트 대상 월 (YY/MM 형식)" },
      "stats": { "type": "object", "description": "getStats에서 반환된 통계 데이터" }
    },
    "required": ["month", "stats"]
  }
}
```

---

## 대시보드 API

채팅을 거치지 않고 React 대시보드가 직접 호출하는 엔드포인트.

### GET /api/dashboard/:month

해당 월의 대시보드 렌더링용 데이터를 반환한다.

**Path Parameters**

| 파라미터 | 타입 | 설명 |
|----------|------|------|
| month | string | 조회할 월 (YY/MM, 예: 25/04) |

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "month": "25/04",
    "totalIncome": 3000000,
    "totalExpense": 1250000,
    "balance": 1750000,
    "byCategory": {
      "식비": 450000,
      "교통": 150000,
      "주거": 500000,
      "생활": 100000,
      "자기계발": 50000
    },
    "prevMonthComparison": {
      "totalExpense": 12.5,
      "byCategory": {
        "식비": -5.2,
        "교통": 20.0
      }
    },
    "transactions": [ ... ]
  }
}
```

---

## 백업/복원 API

### GET /api/export

전체 거래 내역을 JSON 파일로 내보낸다.

**Response** `200 OK`

```
Content-Type: application/json
Content-Disposition: attachment; filename="monelyze-export-250403.json"
```

```json
{
  "exportedAt": "2025-04-03T12:00:00Z",
  "transactions": [ ... ]
}
```

### POST /api/import

JSON 파일로부터 거래 내역을 가져온다. 기존 데이터에 병합한다.

**Request Body**

```json
{
  "transactions": [ ... ]
}
```

**Response** `200 OK`

```json
{
  "success": true,
  "data": {
    "imported": 150,
    "skipped": 3,
    "total": 153
  }
}
```

---

## Swagger 주석 작성 규칙

모든 라우트 핸들러에 아래 형식의 JSDoc + Swagger 주석을 작성한다.
`swagger-jsdoc` + `swagger-ui-express`를 사용하여 `/api-docs`에서 문서를 확인할 수 있도록 한다.

### 주석 예시

```javascript
/**
 * @swagger
 * /api/chat:
 *   post:
 *     summary: 자연어 채팅 (Agent 루프)
 *     tags: [Chat]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 example: "어제 치킨 25000원 먹었어"
 *     responses:
 *       200:
 *         description: Agent 처리 완료
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     reply:
 *                       type: string
 *                     toolsUsed:
 *                       type: array
 *                       items:
 *                         type: string
 */
```

### Swagger 태그

| Tag | 설명 |
|-----|------|
| Chat | 자연어 채팅 (ReAct Agent) |
| Dashboard | 대시보드 데이터 조회 |
| Backup | 내보내기/가져오기 |
