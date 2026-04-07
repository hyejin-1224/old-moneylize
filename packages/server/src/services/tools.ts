import type Anthropic from '@anthropic-ai/sdk';

export const tools: Anthropic.Tool[] = [
  {
    name: 'addTransaction',
    description:
      '새 거래 내역을 추가한다. 사용자 입력에서 날짜, 수입/지출 여부, 카테고리, 금액, 메모를 추출하여 저장한다.',
    input_schema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: '날짜 (YYYY-MM-DD 형식)' },
        type: { type: 'string', enum: ['INCOME', 'EXPENSE'], description: '수입 또는 지출' },
        categoryName: {
          type: 'string',
          description: '카테고리명 (기본 카테고리 또는 그룹 커스텀 카테고리)',
        },
        amount: { type: 'integer', description: '금액 (원 단위 정수)' },
        memo: { type: 'string', description: '거래 내용 메모 (최대 100자)' },
      },
      required: ['date', 'type', 'categoryName', 'amount'],
    },
  },
  {
    name: 'getTransactions',
    description: '거래 내역을 조회한다. 기간, 타입, 카테고리, 메모 키워드로 필터링 가능하다.',
    input_schema: {
      type: 'object',
      properties: {
        startDate: { type: 'string', description: '조회 시작일 (YYYY-MM-DD)' },
        endDate: { type: 'string', description: '조회 종료일 (YYYY-MM-DD)' },
        type: { type: 'string', enum: ['INCOME', 'EXPENSE'], description: '수입/지출 필터' },
        categoryName: { type: 'string', description: '카테고리명 필터' },
        keyword: { type: 'string', description: '메모 검색 키워드' },
      },
    },
  },
  {
    name: 'updateTransaction',
    description: '기존 거래 내역을 수정한다. id로 대상을 지정하고, 변경할 필드만 전달한다.',
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '수정할 거래의 UUID' },
        date: { type: 'string', description: '변경할 날짜 (YYYY-MM-DD)' },
        type: { type: 'string', enum: ['INCOME', 'EXPENSE'] },
        categoryName: { type: 'string', description: '변경할 카테고리명' },
        amount: { type: 'integer', description: '변경할 금액' },
        memo: { type: 'string', description: '변경할 메모' },
      },
      required: ['id'],
    },
  },
  {
    name: 'deleteTransaction',
    description: '거래 내역을 삭제한다. id로 대상을 지정한다.',
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '삭제할 거래의 UUID' },
      },
      required: ['id'],
    },
  },
  {
    name: 'getStats',
    description:
      '지정한 월의 통계를 계산한다. 수입/지출 합계, 카테고리별 지출 비율, 전월 대비 증감을 포함한다.',
    input_schema: {
      type: 'object',
      properties: {
        year: { type: 'integer', description: '연도' },
        month: { type: 'integer', description: '월 (1-12)' },
      },
      required: ['year', 'month'],
    },
  },
  {
    name: 'generateReport',
    description:
      '지정한 월의 통계 기반 분석 리포트를 생성한다. 소비 패턴을 분석하여 페르소나를 부여하고 총평을 작성한다. 이전에 getStats로 통계를 먼저 조회한 뒤 호출한다.',
    input_schema: {
      type: 'object',
      properties: {
        year: { type: 'integer', description: '리포트 대상 연도' },
        month: { type: 'integer', description: '리포트 대상 월' },
        stats: { type: 'object', description: 'getStats에서 반환된 통계 데이터' },
      },
      required: ['year', 'month', 'stats'],
    },
  },
  {
    name: 'createCategory',
    description:
      '새 커스텀 카테고리를 생성한다. 기본 카테고리에 없는 분류가 필요할 때 사용한다. ("교육 카테고리 추가해줘")',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '카테고리 이름' },
        type: {
          type: 'string',
          enum: ['INCOME', 'EXPENSE'],
          description: '수입 또는 지출 카테고리',
        },
        icon: { type: 'string', description: '카테고리 아이콘 이모지 (예: 📚)' },
      },
      required: ['name', 'type'],
    },
  },
  {
    name: 'getCategories',
    description: '사용 가능한 카테고리 목록을 조회한다. ("카테고리 뭐 있어?")',
    input_schema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['INCOME', 'EXPENSE'],
          description: '수입/지출 필터 (생략 시 전체)',
        },
      },
    },
  },
  {
    name: 'deleteCategory',
    description:
      '커스텀 카테고리를 삭제한다. 기본 카테고리나 거래에서 사용 중인 카테고리는 삭제할 수 없다. ("교육 카테고리 삭제해줘")',
    input_schema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '삭제할 카테고리 이름' },
        type: {
          type: 'string',
          enum: ['INCOME', 'EXPENSE'],
          description: '카테고리 타입 (생략 시 전체에서 검색)',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'setBudget',
    description:
      '특정 월의 예산을 설정하거나 수정한다. categoryName 지정 시 해당 카테고리 예산, 미지정 시 전체 예산을 설정한다. ("이번 달 식비 예산 50만원으로 설정해줘")',
    input_schema: {
      type: 'object',
      properties: {
        year: { type: 'integer', description: '연도' },
        month: { type: 'integer', description: '월 (1-12)' },
        categoryName: { type: 'string', description: '카테고리명 (생략 시 전체 예산)' },
        amount: { type: 'integer', description: '예산 금액 (원 단위 정수)' },
      },
      required: ['year', 'month', 'amount'],
    },
  },
  {
    name: 'getBudgetStatus',
    description:
      '지정한 월의 예산 대비 지출 현황을 조회한다. 전체 예산 소진율과 카테고리별 예산 vs 실제 지출을 반환한다. ("예산 얼마나 남았어?", "식비 예산 괜찮아?")',
    input_schema: {
      type: 'object',
      properties: {
        year: { type: 'integer', description: '연도' },
        month: { type: 'integer', description: '월 (1-12)' },
      },
      required: ['year', 'month'],
    },
  },
  {
    name: 'getCompareStats',
    description:
      '비교형 그룹에서 멤버별 카테고리 지출을 비교한다. 그룹 평균 대비 내 위치 인사이트를 제공할 때 사용한다. ("그룹 평균이랑 비교해줘", "다른 멤버들이랑 비교해줘")',
    input_schema: {
      type: 'object',
      properties: {
        year: { type: 'integer', description: '연도' },
        month: { type: 'integer', description: '월 (1-12)' },
      },
      required: ['year', 'month'],
    },
  },
];
