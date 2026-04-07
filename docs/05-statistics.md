# Feature: 월별 요약/통계

> Phase 3 | 문서: `features/05-statistics.md`

## 개요

월별 수입/지출 요약, 카테고리별 비율, 추이 차트, 그룹 내 사용자 비교 통계를 제공한다.

## API 엔드포인트

| Method | Path | 설명 | Auth |
|--------|------|------|------|
| GET | `/api/v1/groups/:groupId/stats/monthly` | 월별 요약 | ✓ |
| GET | `/api/v1/groups/:groupId/stats/category` | 카테고리별 집계 | ✓ |
| GET | `/api/v1/groups/:groupId/stats/trend` | 월간 추이 (최근 N개월) | ✓ |
| GET | `/api/v1/groups/:groupId/stats/members` | 멤버별 지출 비교 | ✓ |

### 월별 요약 응답

```json
// GET /api/v1/groups/:groupId/stats/monthly?year=2026&month=4
{
  "year": 2026,
  "month": 4,
  "income": 3500000,
  "expense": 1350000,
  "balance": 2150000,
  "transactionCount": 42
}
```

### 카테고리별 집계 응답

```json
// GET /api/v1/groups/:groupId/stats/category?year=2026&month=4&type=EXPENSE
{
  "items": [
    { "category": { "id": "...", "name": "식비", "icon": "🍽️" }, "amount": 420000, "percentage": 31.1, "count": 18 },
    { "category": { "id": "...", "name": "교통", "icon": "🚌" }, "amount": 150000, "percentage": 11.1, "count": 8 }
  ],
  "total": 1350000
}
```

### 추이 응답

```json
// GET /api/v1/groups/:groupId/stats/trend?months=6
{
  "data": [
    { "year": 2025, "month": 11, "income": 3500000, "expense": 1800000 },
    { "year": 2025, "month": 12, "income": 3500000, "expense": 2200000 }
  ]
}
```

## 화면 구성

### 대시보드

- 이번 달 수입/지출/잔액 카드
- 카테고리별 지출 파이 차트
- 최근 6개월 수입/지출 추이 라인 차트
- 멤버별 지출 바 차트 (그룹 멤버 2명 이상일 때)

### 맞춤형 분석 (Post-MVP 또는 AI 챗봇 연동)

- 전월 대비 증감
- 카테고리별 전월 대비 변화
- 지출 패턴 인사이트

## Acceptance Criteria

- [ ] 거래가 없는 달도 0으로 표시
- [ ] 카테고리별 비율 합계 = 100%
- [ ] 추이 차트에서 기간 선택 가능 (3/6/12개월)
- [ ] 그룹 멤버별 지출 비교 표시
