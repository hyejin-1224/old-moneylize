# Feature: 수입/지출 거래

> Phase 2 | 문서: `features/02-transaction.md`

## 개요

그룹 내 수입/지출 거래를 등록, 조회, 수정, 삭제한다.

## 데이터 모델

→ [ARCHITECTURE.md](../ARCHITECTURE.md) 참조: Transaction

## API 엔드포인트

| Method | Path | 설명 | Auth |
|--------|------|------|------|
| POST | `/api/v1/groups/:groupId/transactions` | 거래 등록 | ✓ |
| GET | `/api/v1/groups/:groupId/transactions` | 거래 목록 조회 | ✓ |
| GET | `/api/v1/groups/:groupId/transactions/:id` | 거래 상세 | ✓ |
| PUT | `/api/v1/groups/:groupId/transactions/:id` | 거래 수정 | ✓ |
| DELETE | `/api/v1/groups/:groupId/transactions/:id` | 거래 삭제 | ✓ |

## 쿼리 파라미터 (목록 조회)

| 파라미터 | 타입 | 설명 |
|----------|------|------|
| startDate | string | 시작 날짜 (YYYY-MM-DD) |
| endDate | string | 종료 날짜 |
| type | enum | INCOME / EXPENSE |
| categoryId | UUID | 카테고리 필터 |
| page | number | 페이지 (default: 1) |
| limit | number | 항목 수 (default: 20) |

## 요청/응답 예시

### 거래 등록

```json
// POST /api/v1/groups/:groupId/transactions
// Request
{
  "type": "EXPENSE",
  "amount": 15000,
  "categoryId": "...",
  "date": "2026-04-06",
  "memo": "점심 김치찌개"
}

// Response 201
{
  "id": "...",
  "type": "EXPENSE",
  "amount": 15000,
  "category": { "id": "...", "name": "식비", "icon": "🍽️" },
  "user": { "id": "...", "name": "지성" },
  "date": "2026-04-06",
  "memo": "점심 김치찌개",
  "createdAt": "..."
}
```

### 거래 목록

```json
// GET /api/v1/groups/:groupId/transactions?startDate=2026-04-01&endDate=2026-04-30
// Response 200
{
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3
  }
}
```

## 화면 구성

### 거래 입력 폼

- 금액 입력 (숫자 키패드 우선)
- 수입/지출 토글
- 카테고리 선택 (그리드)
- 날짜 선택 (기본: 오늘)
- 메모 입력 (선택)

### 거래 목록

- 날짜별 그룹핑
- 각 항목: 카테고리 아이콘 + 메모 + 금액
- 일별 소계 표시
- 스와이프 또는 롱프레스로 수정/삭제
- 상단 기간 필터 + 카테고리 필터

## Acceptance Criteria

- [ ] 그룹 멤버만 해당 그룹 거래 등록/조회 가능
- [ ] 금액은 양수 정수만 허용
- [ ] 날짜/카테고리 필터 조합 동작
- [ ] 페이지네이션 정상 동작
- [ ] 거래 수정 시 updatedAt 갱신
- [ ] 거래 삭제 후 목록에서 즉시 반영
