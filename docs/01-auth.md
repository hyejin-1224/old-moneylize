# Feature: 인증 + 그룹 + 역할 관리

> Phase 1 | 문서: `features/01-auth.md`

## 개요

다중 사용자 인증, 그룹 기반 가계부 공유, 역할별 권한 제어를 제공한다.

## 데이터 모델

→ [ARCHITECTURE.md](https://claude.ai/ARCHITECTURE.md) 참조: User, Group, GroupMember

### GroupMember.role

| 역할   | 설명                                       |
| ------ | ------------------------------------------ |
| OWNER  | 그룹 생성자. 모든 권한 보유. 그룹당 1명    |
| ADMIN  | 관리자. 멤버/카테고리/예산 관리 가능       |
| MEMBER | 일반 멤버. 거래 입력/조회/챗봇 사용만 가능 |

------

## 역할별 권한 매트릭스

| 기능                       | OWNER    | ADMIN        | MEMBER |
| -------------------------- | -------- | ------------ | ------ |
| 거래 등록/수정/삭제 (본인) | ✅        | ✅            | ✅      |
| 거래 조회                  | ✅        | ✅            | ✅      |
| 통계/리포트 조회           | ✅        | ✅            | ✅      |
| 챗봇 사용                  | ✅        | ✅            | ✅      |
| 카테고리 생성/수정/삭제    | ✅        | ✅            | ❌      |
| 예산 설정/수정/삭제        | ✅        | ✅            | ❌      |
| 멤버 초대                  | ✅        | ✅            | ❌      |
| 멤버 강제 퇴장             | ✅ (전체) | ✅ (MEMBER만) | ❌      |
| 타인 거래 수정/삭제        | ✅        | ✅            | ❌      |
| 멤버 역할 변경             | ✅        | ❌            | ❌      |
| 그룹 이름 수정             | ✅        | ❌            | ❌      |
| 그룹 삭제                  | ✅        | ❌            | ❌      |

### 권한 미들웨어 체인

```
requireAuth → requireGroupMember → requireRole(['OWNER', 'ADMIN'])
```

- `requireAuth`: JWT 검증
- `requireGroupMember`: 해당 그룹 멤버 확인 + req에 role 주입
- `requireRole(roles)`: 최소 역할 체크. 생략 시 MEMBER 이상이면 통과

### 프론트 권한 처리

- MEMBER: 카테고리/예산 관리 버튼 숨김, 타인 거래 수정/삭제 불가
- ADMIN: 그룹 설정(이름 수정, 삭제, 역할 변경) 불가
- OWNER: 모든 기능 접근 가능

------

## API 엔드포인트

### 인증

| Method | Path                    | 설명              | Auth |
| ------ | ----------------------- | ----------------- | ---- |
| POST   | `/api/v1/auth/register` | 회원가입          | ✗    |
| POST   | `/api/v1/auth/login`    | 로그인 (JWT 발급) | ✗    |
| POST   | `/api/v1/auth/refresh`  | 토큰 갱신         | ✗    |
| GET    | `/api/v1/auth/me`       | 내 정보 조회      | ✓    |

### 그룹

| Method | Path                 | 설명                  | 최소 역할 |
| ------ | -------------------- | --------------------- | --------- |
| POST   | `/api/v1/groups`     | 그룹 생성             | (인증만)  |
| GET    | `/api/v1/groups`     | 내 그룹 목록          | (인증만)  |
| GET    | `/api/v1/groups/:id` | 그룹 상세 (멤버 포함) | MEMBER    |
| PUT    | `/api/v1/groups/:id` | 그룹 이름 수정        | OWNER     |
| DELETE | `/api/v1/groups/:id` | 그룹 삭제             | OWNER     |

### 멤버 관리

| Method | Path                                      | 설명             | 최소 역할 |
| ------ | ----------------------------------------- | ---------------- | --------- |
| POST   | `/api/v1/groups/:id/members`              | 멤버 초대        | ADMIN     |
| GET    | `/api/v1/groups/:id/members`              | 멤버 목록 조회   | MEMBER    |
| PUT    | `/api/v1/groups/:id/members/:userId/role` | 멤버 역할 변경   | OWNER     |
| DELETE | `/api/v1/groups/:id/members/:userId`      | 멤버 강제 퇴장   | ADMIN     |
| DELETE | `/api/v1/groups/:id/members/me`           | 그룹 탈퇴 (본인) | MEMBER    |

------

## 요청/응답 예시

### 회원가입

```json
// POST /api/v1/auth/register
// Request
{ "email": "user@example.com", "password": "...", "name": "지성" }

// Response 201
{ "user": { "id": "...", "email": "...", "name": "..." }, "token": { "accessToken": "...", "refreshToken": "..." } }
```

### 로그인

```json
// POST /api/v1/auth/login
// Request
{ "email": "user@example.com", "password": "..." }

// Response 200
{ "token": { "accessToken": "...", "refreshToken": "..." } }
```

### 멤버 역할 변경

```json
// PUT /api/v1/groups/:id/members/:userId/role
// Request
{ "role": "ADMIN" }

// Response 200
{ "success": true, "data": { "userId": "...", "role": "ADMIN" } }
```

### 그룹 탈퇴

```json
// DELETE /api/v1/groups/:id/members/me

// Response 200
{ "success": true }

// OWNER가 탈퇴 시도 시 Response 400
{ "success": false, "error": "그룹 소유자는 소유권을 이전한 후 탈퇴할 수 있습니다." }
```

------

## 화면 구성

### 로그인/회원가입

- 이메일 + 비밀번호 폼
- 로그인 ↔ 회원가입 전환

### 그룹 선택

- 로그인 후 그룹 선택 화면
- 그룹 생성 버튼
- 그룹 선택 시 해당 그룹의 가계부로 진입

### 그룹 설정 (OWNER/ADMIN 접근)

- 멤버 목록 (이름, 이메일, 역할, 가입일)
- 멤버 역할 변경 드롭다운 (OWNER만 표시)
- 멤버 강제 퇴장 버튼 (OWNER: 전체, ADMIN: MEMBER만)
- 그룹 이름 수정 (OWNER만 표시)
- 그룹 삭제 버튼 + 확인 모달 (OWNER만 표시)
- 그룹 탈퇴 버튼 (OWNER 제외 모든 멤버에게 표시)

------

## Acceptance Criteria

### 인증

- [ ] 이메일 중복 가입 시 409 에러 반환
- [ ] 잘못된 비밀번호로 로그인 시 401 에러 반환
- [ ] JWT 만료 시 refresh token으로 갱신 가능

### 그룹 + 역할

- [ ] 그룹 생성 시 생성자가 OWNER로 자동 등록
- [ ] OWNER만 그룹 이름 수정/삭제 가능
- [ ] OWNER만 멤버 역할 변경 가능
- [ ] ADMIN은 MEMBER만 강제 퇴장 가능 (ADMIN/OWNER 불가)
- [ ] MEMBER는 카테고리/예산 관리 접근 불가
- [ ] MEMBER는 타인 거래 수정/삭제 불가
- [ ] OWNER는 소유권 이전 전까지 탈퇴 불가
- [ ] 비멤버가 그룹 데이터 접근 시 403 반환
- [ ] 프론트에서 역할에 따라 UI 요소 숨김/비활성화 처리
