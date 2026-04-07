## 프로젝트 개요

Monelyze - LLM 기반 지능형 챗봇 가계부 (다중 사용자, 그룹 가계부)

## 기술 스택

- Backend: Node.js + TypeScript + Express + Prisma + PostgreSQL
- Frontend: React (Vite) + TypeScript
- AI: Claude API (tool use, ReAct 패턴)
- 인프라: Docker Compose

## 문서 구조

- `docs/PRD.md` — 프로젝트 요구사항 정의
- `docs/ARCHITECTURE.md` — 시스템 구조, 데이터 모델, 컨벤션
- `docs/MILESTONES.md` — Phase별 작업 목록 및 진행 상태
- `docs/features/01-auth.md` — Phase 1: 인증 + 그룹
- `docs/features/02-transaction.md` — Phase 2: 수입/지출 CRUD
- `docs/features/03-category.md` — Phase 2: 카테고리 분류
- `docs/features/04-budget.md` — Phase 3: 예산 설정
- `docs/features/05-statistics.md` — Phase 3: 월별 통계
- `docs/features/06-ai-chat.md` — Phase 4: AI 챗봇
- `docs/features/07-group-type.md` — Phase 5: 그룹 유형 (공유형/비교형)
- `docs/REPOSITORY_POLICY.md` — 브랜치 전략, 커밋 컨벤션, 코드 스타일

## 컨벤션

- API 경로: `/api/v1/...`
- 에러 응답: `{ error: { code: string, message: string } }`
- 날짜: ISO 8601
- 금액: 정수 (원 단위)
- 코드 스타일: TypeScript strict mode
- 브랜치/커밋/코드 스타일: `docs/REPOSITORY_POLICY.md` 준수
- Swagger: 모든 라우트에 JSDoc + Swagger 주석 작성 (규칙은 `docs/ARCHITECTURE.md` 참고)

## 작업 방식

- 현재 Phase의 feature 문서를 참고하여 구현
- 작업 완료 시 MILESTONES.md 상태 업데이트
- 새 기능 추가 시 해당 feature 문서 먼저 업데이트

- 데이트
