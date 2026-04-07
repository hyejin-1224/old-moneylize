# Feature: 카테고리 분류

> Phase 2 | 문서: `features/03-category.md`

## 개요

시스템 기본 카테고리 + 그룹별 커스텀 카테고리 관리.

## 데이터 모델

→ [ARCHITECTURE.md](../ARCHITECTURE.md) 참조: Category

## 시스템 기본 카테고리 (시드 데이터)

### 지출

| 이름 | 아이콘 |
|------|--------|
| 식비 | 🍽️ |
| 교통 | 🚌 |
| 주거 | 🏠 |
| 통신 | 📱 |
| 의류 | 👕 |
| 의료 | 🏥 |
| 문화/여가 | 🎮 |
| 교육 | 📚 |
| 기타 지출 | 💸 |

### 수입

| 이름 | 아이콘 |
|------|--------|
| 급여 | 💰 |
| 부수입 | 💵 |
| 용돈 | 🎁 |
| 기타 수입 | 📈 |

## API 엔드포인트

| Method | Path | 설명 | Auth |
|--------|------|------|------|
| GET | `/api/v1/groups/:groupId/categories` | 카테고리 목록 (기본 + 커스텀) | ✓ |
| POST | `/api/v1/groups/:groupId/categories` | 커스텀 카테고리 생성 | ✓ |
| PUT | `/api/v1/groups/:groupId/categories/:id` | 커스텀 카테고리 수정 | ✓ |
| DELETE | `/api/v1/groups/:groupId/categories/:id` | 커스텀 카테고리 삭제 | ✓ |

## Acceptance Criteria

- [ ] 시스템 기본 카테고리는 모든 그룹에서 조회 가능
- [ ] 기본 카테고리는 수정/삭제 불가
- [ ] 커스텀 카테고리 삭제 시 해당 카테고리를 사용하는 거래가 있으면 삭제 불가 (또는 기타로 이관)
- [ ] 수입/지출 타입에 맞는 카테고리만 필터링 가능
