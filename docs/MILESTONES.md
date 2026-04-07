# Milestones

## Phase 1 — 인증 + 프로젝트 기반

- **기간**: ~1주
- **문서**: [features/01-auth.md](features/01-auth.md)
- **목표**: 프로젝트 보일러플레이트, DB, 인증, 그룹 기능
- **완료 기준**: 회원가입 → 로그인 → 그룹 생성 → 멤버 초대 플로우 동작

| 작업 | 상태 |
|------|------|
| 모노레포 + Docker Compose 세팅 | ✅ |
| Prisma 스키마 (User, Group, GroupMember) | ✅ |
| 회원가입 / 로그인 API | ✅ |
| JWT 미들웨어 | ✅ |
| 그룹 CRUD + 멤버 관리 API | ✅ |
| OWNER/ADMIN/MEMBER 역할 체계 + 권한 미들웨어 | ✅ |
| 멤버 목록/역할 변경/강제 퇴장/그룹 탈퇴 API | ✅ |
| 프론트: 로그인/회원가입 페이지 | ✅ |
| 프론트: 그룹 선택/생성 페이지 | ✅ |
| 프론트: 그룹 설정 페이지 (멤버 관리) | ✅ |
| 프론트: 역할별 UI 숨김/비활성화 | ✅ |

## Phase 2 — 핵심 가계부

- **기간**: ~1.5주
- **문서**: [features/02-transaction.md](features/02-transaction.md), [features/03-category.md](features/03-category.md)
- **목표**: 수입/지출 CRUD + 카테고리 관리
- **완료 기준**: 거래 입력 → 목록 조회 → 필터링 → 수정/삭제 플로우 동작

| 작업 | 상태 |
|------|------|
| Prisma 스키마 (Category, Transaction) | ✅ |
| 기본 카테고리 시드 데이터 | ✅ |
| 카테고리 CRUD API | ✅ |
| 거래 CRUD API | ✅ |
| 거래 목록 필터/페이지네이션 | ✅ |
| 프론트: 거래 입력 폼 | ✅ |
| 프론트: 거래 목록 페이지 | ✅ |
| 프론트: 카테고리 관리 페이지 | ✅ |

## Phase 3 — 분석 + 예산

- **기간**: ~1.5주
- **문서**: [features/04-budget.md](features/04-budget.md), [features/05-statistics.md](features/05-statistics.md)
- **목표**: 월별 통계 대시보드 + 예산 관리
- **완료 기준**: 대시보드에서 이번 달 요약/차트 확인, 예산 초과 경고 표시

| 작업 | 상태 |
|------|------|
| Prisma 스키마 (Budget) | ✅ |
| 통계 집계 API (월별, 카테고리별) | ✅ |
| 예산 CRUD API | ✅ |
| 예산 대비 지출 현황 API | ✅ |
| 프론트: 대시보드 (요약 + 차트) | ✅ |
| 프론트: 예산 설정 페이지 | ✅ |

## Phase 4 — AI 챗봇

- **기간**: ~2주
- **문서**: [features/06-ai-chat.md](features/06-ai-chat.md)
- **목표**: Claude API 기반 ReAct Agent로 챗봇 가계부
- **완료 기준**: 자연어로 거래 등록/조회/분석 가능

| 작업 | 상태 |
|------|------|
| Claude API 연동 (tool use) | ✅ |
| ReAct Agent 구현 | ✅ |
| Tool 정의 (거래 등록/조회/통계) | ✅ |
| 프론트: 챗 UI | ✅ |
| 프론트: 챗 응답 렌더링 (차트, 테이블 등) | ✅ |

## Phase 5 — 그룹 유형 (공유형 / 비교형)

- **기간**: ~2주
- **문서**: features/07-group-type.md
- **목표**: 그룹을 공유형(SHARED)과 비교형(COMPARE)으로 구분하여 접근 제어 분기
- **완료 기준**: 비교형 그룹에서 카테고리별 멤버 지출 비교 + 그룹 평균 인사이트 동작

| 작업                                               | 상태 |
| -------------------------------------------------- | ---- |
| Group.type 필드 추가 + 마이그레이션                | ✅    |
| GroupMember.totalVisible 필드 추가                 | ✅    |
| Budget.userId 필드 추가 (비교형 개인 예산)         | ✅    |
| 거래 API 접근 제어 분기 (SHARED/COMPARE)           | ✅    |
| 비교 통계 API (stats/compare)                      | ✅    |
| 예산 API 접근 제어 분기                            | ✅    |
| 챗봇 그룹 유형별 동작 분기                         | ✅    |
| 프론트: 그룹 생성 시 유형 선택                     | ✅    |
| 프론트: 비교형 대시보드 (비교 차트, 평균 인사이트) | ✅    |
| 프론트: 총 지출 공개/비공개 설정                   | ✅    |
