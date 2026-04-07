# Architecture

## 시스템 구조

```
┌──────────────┐     ┌──────────────────┐     ┌────────────┐
│   React SPA  │────▶│  Express API     │────▶│ PostgreSQL │
│   (Frontend) │◀────│  (Backend)       │◀────│            │
└──────────────┘     │                  │     └────────────┘
                     │  Claude API      │
                     │  (ReAct Agent)   │
                     └──────────────────┘
```

## 기술 스택

| 레이어            | 기술                         | 비고                   |
| ----------------- | ---------------------------- | ---------------------- |
| Runtime           | Node.js + TypeScript         |                        |
| Backend Framework | Express                      |                        |
| Frontend          | React                        | Vite 기반              |
| Database          | PostgreSQL                   | Docker Compose         |
| ORM               | Prisma                       | 마이그레이션 관리 포함 |
| 인증              | JWT (access + refresh token) |                        |
| LLM               | Claude API (Sonnet)          | ReAct 패턴, Phase 4    |
| 차트              | Recharts (TBD)               |                        |

## 프로젝트 구조

```
monelyze/
├── docker-compose.yml
├── packages/
│   ├── server/           # Express API
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── middlewares/
│   │   │   ├── prisma/
│   │   │   └── app.ts
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── client/           # React SPA
│       ├── src/
│       │   ├── pages/
│       │   ├── components/
│       │   ├── hooks/
│       │   ├── api/
│       │   └── App.tsx
│       ├── package.json
│       └── tsconfig.json
├── docs/
├── CLAUDE.md
└── package.json          # workspace root
```

## 데이터 모델

### User

| 필드      | 타입      | 설명        |
| --------- | --------- | ----------- |
| id        | UUID      | PK          |
| email     | string    | unique      |
| password  | string    | bcrypt 해시 |
| name      | string    | 표시 이름   |
| createdAt | timestamp |             |

### Group

| 필드      | 타입      | 설명                              |
| --------- | --------- | --------------------------------- |
| id        | UUID      | PK                                |
| name      | string    | 그룹명                            |
| type      | enum      | SHARED / COMPARE (기본값: SHARED) |
| ownerId   | UUID      | FK → User, 그룹 생성자            |
| createdAt | timestamp |                                   |

### GroupMember

| 필드         | 타입      | 설명                                              |
| ------------ | --------- | ------------------------------------------------- |
| id           | UUID      | PK                                                |
| groupId      | UUID      | FK → Group                                        |
| userId       | UUID      | FK → User                                         |
| role         | enum      | OWNER / ADMIN / MEMBER                            |
| totalVisible | boolean   | 월 총 지출 공개 여부 (비교형 전용, 기본값: false) |
| joinedAt     | timestamp |                                                   |

### Category

| 필드      | 타입      | 설명                              |
| --------- | --------- | --------------------------------- |
| id        | UUID      | PK                                |
| name      | string    | 카테고리명                        |
| type      | enum      | INCOME / EXPENSE                  |
| icon      | string?   | 아이콘 식별자                     |
| isDefault | boolean   | 시스템 기본 카테고리 여부         |
| groupId   | UUID?     | FK → Group (null이면 시스템 기본) |
| createdAt | timestamp |                                   |

### Transaction

| 필드       | 타입      | 설명               |
| ---------- | --------- | ------------------ |
| id         | UUID      | PK                 |
| type       | enum      | INCOME / EXPENSE   |
| amount     | integer   | 원 단위 정수       |
| categoryId | UUID      | FK → Category      |
| groupId    | UUID      | FK → Group         |
| userId     | UUID      | FK → User (입력자) |
| date       | date      | 거래 날짜          |
| memo       | string?   |                    |
| createdAt  | timestamp |                    |
| updatedAt  | timestamp |                    |

### Budget

| 필드       | 타입      | 설명                                                     |
| ---------- | --------- | -------------------------------------------------------- |
| id         | UUID      | PK                                                       |
| groupId    | UUID      | FK → Group                                               |
| year       | integer   |                                                          |
| month      | integer   | 1-12                                                     |
| categoryId | UUID?     | FK → Category (null이면 전체 예산)                       |
| userId     | UUID?     | FK → User. SHARED면 null(그룹 공동), COMPARE면 본인 예산 |
| amount     | integer   |                                                          |
| createdAt  | timestamp |                                                          |
| updatedAt  | timestamp |                                                          |

## 컨벤션

- API 경로: `/api/v1/...`
- 에러 응답: `{ error: { code: string, message: string } }`
- 날짜 포맷: ISO 8601
- 금액: 정수(원 단위), 프론트에서 포맷팅

## Swagger API 문서

`swagger-jsdoc` + `swagger-ui-express`를 사용하여 `/api-docs`에서 API 문서를 제공한다.

### 규칙

- 모든 라우트 핸들러에 JSDoc + Swagger 주석 작성
- 태그: Chat, Auth, Group, Transaction, Category, Budget, Statistics, Dashboard, Backup
- 그룹 유형 enum: `GroupType` (SHARED / COMPARE)

### 주석 예시

```typescript
/**
 * @swagger
 * /api/v1/groups/{groupId}/chat:
 *   post:
 *     summary: 자연어 채팅 (Agent 루프)
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [message]
 *             properties:
 *               message:
 *                 type: string
 *                 example: "어제 치킨 25000원 먹었어"
 *     responses:
 *       200:
 *         description: Agent 처리 완료
 */
```
