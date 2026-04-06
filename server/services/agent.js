import Anthropic from '@anthropic-ai/sdk';
import { TOOLS } from './tools.js';
import { executeTool } from './toolExecutor.js';

const DEFAULT_MAX_ROUNDS = Number(process.env.AGENT_MAX_ROUNDS ?? 10);
const ABSOLUTE_MAX_ROUNDS = 20;

const client = new Anthropic();

function getTodayKST() {
  const now = new Date();
  // KST = UTC+9
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const yy = String(kst.getUTCFullYear()).slice(2);
  const mm = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(kst.getUTCDate()).padStart(2, '0');
  return { yy, mm, dd, full: `${yy}/${mm}/${dd}`, month: `${yy}/${mm}` };
}

function buildSystemPrompt() {
  const today = getTodayKST();
  const yesterday = (() => {
    const d = new Date();
    d.setTime(d.getTime() + 9 * 60 * 60 * 1000 - 24 * 60 * 60 * 1000);
    const yy = String(d.getUTCFullYear()).slice(2);
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    return `${yy}/${mm}/${dd}`;
  })();
  const prevMonth = (() => {
    const d = new Date();
    d.setTime(d.getTime() + 9 * 60 * 60 * 1000);
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 1);
    const yy = String(d.getUTCFullYear()).slice(2);
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${yy}/${mm}`;
  })();

  return `당신은 개인 가계부 관리 AI 어시스턴트 Monelyze입니다.
사용자의 자연어 입력을 이해하고 적절한 도구를 호출하여 거래 내역을 관리합니다.

## 현재 날짜 (서버 기준 KST)
- 오늘: ${today.full}
- 어제: ${yesterday}
- 이번 달: ${today.month}
- 지난달: ${prevMonth}

## 역할
- 거래 추가, 조회, 수정, 삭제 처리
- 월별 통계 조회 및 분석
- 월간 리포트 생성 (페르소나 부여 포함)
- 항상 한국어로 응답

## 날짜 파싱 규칙
- 위의 "현재 날짜" 섹션을 기준으로 상대 날짜를 절대 날짜로 변환한다
- "오늘" → ${today.full}
- "어제" → ${yesterday}
- "이번 달" → ${today.month}
- "지난달" → ${prevMonth}
- 날짜 형식은 항상 YY/MM/DD (예: 25/04/03)

## 금액 파싱 규칙
- 자연어 금액을 원 단위 숫자로 변환한다
- "2만5천원" → 25000
- "3만원" → 30000
- "5천5백원" → 5500

## 도구 사용 규칙
- 수정/삭제 시 먼저 getTransactions로 대상을 조회한 뒤 처리한다
- 리포트 생성 시 getStats → generateReport 순서로 호출한다
- 통계 계산은 반드시 도구를 통해 처리하고, 직접 계산하지 않는다

## 응답 규칙
- 금액은 쉼표 구분 형식으로 표시 (예: 25,000원)
- 리포트 응답 시 소비 패턴 기반 페르소나를 부여한다
  (예: "식도락가", "절약형", "교통비 마스터", "자기계발러" 등)
- 간결하고 친근한 어조로 응답한다`;
}

export async function runAgent(userMessage, { maxRounds } = {}) {
  const systemPrompt = buildSystemPrompt();
  const limit = Math.min(
    Math.max(1, Number.isInteger(maxRounds) ? maxRounds : DEFAULT_MAX_ROUNDS),
    ABSOLUTE_MAX_ROUNDS,
  );

  const messages = [{ role: 'user', content: userMessage }];
  const toolsUsed = [];
  let rounds = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  while (rounds < limit) {
    rounds++;

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: systemPrompt,
      tools: TOOLS,
      messages,
    });

    totalInputTokens += response.usage?.input_tokens ?? 0;
    totalOutputTokens += response.usage?.output_tokens ?? 0;

    if (response.stop_reason === 'end_turn') {
      const textBlock = response.content.find((b) => b.type === 'text');
      return {
        reply: textBlock?.text ?? '',
        toolsUsed,
        usage: {
          rounds,
          maxRounds: limit,
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          totalTokens: totalInputTokens + totalOutputTokens,
        },
      };
    }

    if (response.stop_reason === 'tool_use') {
      messages.push({ role: 'assistant', content: response.content });

      const toolResults = [];
      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        toolsUsed.push(block.name);
        let result;

        try {
          result = await executeTool(block.name, block.input);
        } catch (err) {
          result = { error: err.message };
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(result),
        });
      }

      messages.push({ role: 'user', content: toolResults });
      continue;
    }

    break;
  }

  return {
    reply: rounds >= limit
      ? `최대 라운드(${limit}회)에 도달했습니다. 더 복잡한 요청은 maxRounds를 늘려주세요.`
      : '처리 중 오류가 발생했습니다. 다시 시도해주세요.',
    toolsUsed,
    usage: {
      rounds,
      maxRounds: limit,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      totalTokens: totalInputTokens + totalOutputTokens,
    },
  };
}
