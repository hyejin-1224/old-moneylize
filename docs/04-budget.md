# Feature: 예산 설정

> Phase 3 | 문서: `features/04-budget.md`

## 개요

월별 전체/카테고리별 예산을 설정하고 지출 현황을 추적한다.

## 데이터 모델

→ [ARCHITECTURE.md](../ARCHITECTURE.md) 참조: Budget

## API 엔드포인트

| Method | Path | 설명 | Auth |
|--------|------|------|------|
| GET | `/api/v1/groups/:groupId/budgets` | 예산 목록 (year, month 쿼리) | ✓ |
| POST | `/api/v1/groups/:groupId/budgets` | 예산 설정 | ✓ |
| PUT | `/api/v1/groups/:groupId/budgets/:id` | 예산 수정 | ✓ |
| DELETE | `/api/v1/groups/:groupId/budgets/:id` | 예산 삭제 | ✓ |
| GET | `/api/v1/groups/:groupId/budgets/status` | 예산 대비 지출 현황 | ✓ |

### 예산 현황 응답 예시

```json
// GET /api/v1/groups/:groupId/budgets/status?year=2026&month=4
{
  "total": {
    "budget": 2000000,
    "spent": 1350000,
    "remaining": 650000,
    "percentage": 67.5
  },
  "categories": [
    {
      "category": { "id": "...", "name": "식비", "icon": "🍽️" },
      "budget": 500000,
      "spent": 420000,
      "remaining": 80000,
      "percentage": 84.0,
      "isOver": false
    }
  ]
}
```

## 화면 구성

### 예산 설정 페이지

- 연/월 선택
- 전체 예산 금액 입력
- 카테고리별 예산 추가 (선택)
- 이전 달 예산 복사 기능

### 예산 현황 (대시보드 내)

- 전체 예산 진행률 바
- 카테고리별 진행률 바
- 80% 이상: 주의 (노란색), 100% 초과: 경고 (빨간색)

## Acceptance Criteria

- [ ] 같은 그룹/연/월/카테고리 조합의 예산은 중복 불가 (upsert)
- [ ] 예산 미설정 카테고리는 현황에서 "예산 없음"으로 표시
- [ ] 예산 초과 시 시각적 경고 표시
- [ ] 이전 달 예산 복사 기능 동작
