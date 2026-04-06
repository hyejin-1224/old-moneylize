const CATEGORIES = ['주거', '식비', '자기계발', '교통', '생활', '의료', '경조사', '기타'];

export const TOOLS = [
  {
    name: 'addTransaction',
    description: '새 거래 내역을 추가한다. 사용자 입력에서 날짜, 수입/지출 여부, 카테고리, 금액, 메모를 추출하여 저장한다.',
    input_schema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: '날짜 (YY/MM/DD 형식, 예: 25/04/03)' },
        type: { type: 'string', enum: ['수입', '지출'], description: '수입 또는 지출' },
        category: { type: 'string', enum: CATEGORIES, description: '거래 카테고리' },
        amount: { type: 'number', description: '금액 (원 단위 정수)' },
        memo: { type: 'string', description: '거래 내용 메모 (최대 100자)' },
      },
      required: ['date', 'type', 'category', 'amount'],
    },
  },
  {
    name: 'getTransactions',
    description: '거래 내역을 조회한다. month로 월별 필터링, type으로 수입/지출 필터링이 가능하다.',
    input_schema: {
      type: 'object',
      properties: {
        month: { type: 'string', description: '조회할 월 (YY/MM 형식, 예: 25/04). 생략 시 전체 조회' },
        type: { type: 'string', enum: ['수입', '지출'], description: '수입 또는 지출 필터. 생략 시 전체' },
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
        date: { type: 'string', description: '변경할 날짜 (YY/MM/DD)' },
        type: { type: 'string', enum: ['수입', '지출'] },
        category: { type: 'string', enum: CATEGORIES },
        amount: { type: 'number', description: '변경할 금액' },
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
    description: '지정한 월의 통계를 계산한다. 수입/지출 합계, 카테고리별 지출 비율, 전월 대비 증감을 포함한다.',
    input_schema: {
      type: 'object',
      properties: {
        month: { type: 'string', description: '조회할 월 (YY/MM 형식, 예: 25/04)' },
      },
      required: ['month'],
    },
  },
  {
    name: 'generateReport',
    description: '지정한 월의 통계 기반 분석 리포트 데이터를 생성한다. 반드시 getStats로 통계를 먼저 조회한 뒤 호출한다.',
    input_schema: {
      type: 'object',
      properties: {
        month: { type: 'string', description: '리포트 대상 월 (YY/MM 형식)' },
        stats: { type: 'object', description: 'getStats에서 반환된 통계 데이터' },
      },
      required: ['month', 'stats'],
    },
  },
];
