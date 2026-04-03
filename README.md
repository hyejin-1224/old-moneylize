# AutoLedger

LLM 기반 지능형 카테고리 자동 분류 개인 가계부

## 핵심 기능

- **자연어 입력** — "치킨 25000"만 입력하면 수입/지출 판단 및 카테고리 자동 분류
- **월별 대시보드** — 수입/지출 요약, 카테고리별 비율 차트
- **일별/월별 내역 조회** — 거래 내역 조회, 수정, 삭제
- **월간 분석 리포트** — 소비 패턴 기반 페르소나 부여 및 자연어 총평
- **데이터 백업/복원** — JSON 내보내기·가져오기

## 기술 스택

| 구분 | 기술 |
|------|------|
| Frontend | React, JavaScript |
| Backend | Node.js, Express |
| Storage | JSON 파일 (로컬 파일 시스템) |
| LLM | TBD |

## 프로젝트 구조

```
autoledger/
├── client/                  # Frontend (React)
│   ├── public/
│   ├── src/
│   │   ├── components/      # UI 컴포넌트
│   │   ├── pages/           # 페이지 (입력, 내역, 대시보드, 리포트, 설정)
│   │   ├── api/             # 백엔드 API 호출
│   │   ├── utils/           # 유틸리티 함수
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── server/                  # Backend (Node.js)
│   ├── routes/              # API 라우트
│   │   ├── transactions.js  # 거래 내역 CRUD
│   │   ├── stats.js         # 통계 계산
│   │   └── report.js        # LLM 리포트 생성
│   ├── services/            # 비즈니스 로직
│   │   ├── llm.js           # LLM API 통신
│   │   ├── stats.js         # 통계 계산 로직
│   │   └── storage.js       # JSON 파일 읽기/쓰기
│   ├── data/
│   │   └── data.json        # 거래 내역 저장 파일
│   ├── app.js               # Express 앱 설정
│   ├── server.js            # 서버 진입점
│   └── package.json
│
└── README.md
```

## 시작하기

### 사전 요구 사항

- Node.js 18+
- npm

### 설치

```bash
# 레포 클론
git clone https://github.com/<username>/autoledger.git
cd autoledger

# 백엔드 의존성 설치
cd server
npm install

# 프론트엔드 의존성 설치
cd ../client
npm install
```

### 실행

```bash
# 백엔드 실행 (터미널 1)
cd server
npm run dev

# 프론트엔드 실행 (터미널 2)
cd client
npm run dev
```

## API 엔드포인트

| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | `/api/transactions` | 거래 내역 추가 (LLM 분류 포함) |
| GET | `/api/transactions` | 거래 내역 조회 (월별 필터) |
| PUT | `/api/transactions/:id` | 거래 내역 수정 |
| DELETE | `/api/transactions/:id` | 거래 내역 삭제 |
| GET | `/api/stats/:month` | 월별 통계 조회 |
| GET | `/api/report/:month` | 월간 분석 리포트 생성 |
| GET | `/api/export` | JSON 내보내기 |
| POST | `/api/import` | JSON 가져오기 |

## 카테고리

| 카테고리 | 예시 |
|----------|------|
| 주거 | 월세, 관리비 |
| 식비 | 외식, 장보기, 배달 |
| 자기계발 | 강의, 도서, 자격증 |
| 교통 | 대중교통, 택시, 주유 |
| 생활 | 생활용품, 의류, 통신비 |
| 의료 | 병원, 약국 |
| 경조사 | 축의금, 조의금, 선물 |
| 기타 | 위 카테고리에 해당하지 않는 항목 |

## 아키텍처

```
React (브라우저)
  ↕ REST API
Node.js 서버
  ├── data.json (거래 내역 저장)
  ├── 통계 계산 (합계, 비율, 증감)
  └── LLM API 호출 (분류, 리포트)
```

## 라이선스

MIT
