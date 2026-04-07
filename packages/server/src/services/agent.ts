import Anthropic from '@anthropic-ai/sdk';
import { tools } from './tools.js';
import { executeToolCall } from './toolExecutor.js';
import * as categoryService from './categoryService.js';

const client = new Anthropic();
const MAX_ITERATIONS = 5;

function buildSystemPrompt(
  expenseCategories: string[],
  incomeCategories: string[],
  groupType: 'SHARED' | 'COMPARE' = 'SHARED'
): string {
  const today = new Date().toISOString().split('T')[0];

  const groupTypeContext = groupType === 'COMPARE'
    ? `\n그룹 유형: 비교형(COMPARE)\n- 본인 거래만 조회/등록/수정/삭제할 수 있습니다.\n- "그룹 평균이랑 비교해줘" 또는 비교 분석 요청 시 getCompareStats 도구를 호출합니다.\n- 통계 조회 시 본인 거래 기준으로 집계됩니다.`
    : `\n그룹 유형: 공유형(SHARED)\n- 그룹 전체 거래를 함께 관리합니다.`;

  return `당신은 Monelyze의 AI 가계부 도우미입니다.
사용자가 자연어로 입력한 가계부 관련 요청을 처리합니다.

오늘 날짜: ${today}
${groupTypeContext}

사용 가능한 카테고리 (반드시 아래 목록에서 정확한 이름으로 사용하세요):
- 지출: ${expenseCategories.join(', ')}
- 수입: ${incomeCategories.join(', ')}

규칙:
1. 거래 등록 시 날짜, 금액, 카테고리를 명확히 파악하여 addTransaction 도구를 호출합니다.
2. "어제", "오늘", "그제" 등 상대적 날짜 표현은 오늘 날짜를 기준으로 계산합니다.
3. 모든 숫자 계산은 도구를 통해 백엔드에서 처리합니다. LLM이 직접 계산하지 않습니다.
4. 수정/삭제 요청 시 먼저 getTransactions로 대상을 조회합니다.
5. 동일 날짜에 같은 내용이 여러 건이면 목록을 사용자에게 제시하고 어느 것을 수정/삭제할지 선택을 요청합니다.
6. 리포트 요청 시 getStats → generateReport 순서로 호출합니다.
7. 예산 분석/리포트 요청 시 getBudgetStatus + getStats를 호출하고, 필요하면 generateReport까지 연쇄 호출합니다.
8. 카테고리 목록 조회 요청 시 getCategories를 호출합니다.
9. 새 카테고리 추가 요청 시 createCategory를 호출합니다.
10. 카테고리 삭제 요청 시 deleteCategory를 호출합니다. 삭제 불가 시 이유를 안내합니다.
11. 예산 설정 요청 시 setBudget을 호출합니다. 카테고리명이 불분명하면 getCategories로 목록을 먼저 조회합니다.
12. 예산 현황 조회 요청 시 getBudgetStatus를 호출합니다.
13. 비교형 그룹에서 그룹 평균 비교 요청 시 getCompareStats를 호출하고, 결과를 바탕으로 인사이트를 제공합니다.
14. 가계부와 무관한 대화는 도구 없이 친절하게 응답합니다.
15. 카테고리가 불분명하면 위 목록을 제시하고 사용자에게 선택을 요청합니다.
16. 응답은 간결하고 명확하게, 한국어로 작성합니다.`;
}

export interface AgentEvent {
  type: 'tool_start' | 'tool_end' | 'message' | 'error';
  data: unknown;
}

export interface AgentResult {
  reply: string;
  toolsUsed: string[];
  toolResults: Record<string, unknown>;
}

export async function runAgent(
  messages: Anthropic.MessageParam[],
  context: { userId: string; groupId: string; groupType?: 'SHARED' | 'COMPARE' },
  onEvent: (event: AgentEvent) => void
): Promise<AgentResult> {
  const toolsUsed: string[] = [];
  const toolResults: Record<string, unknown> = {};
  let currentMessages: Anthropic.MessageParam[] = [...messages];

  const [expenseCats, incomeCats] = await Promise.all([
    categoryService.listCategories(context.groupId, 'EXPENSE'),
    categoryService.listCategories(context.groupId, 'INCOME'),
  ]);
  const systemPrompt = buildSystemPrompt(
    expenseCats.map((c) => c.name),
    incomeCats.map((c) => c.name),
    context.groupType ?? 'SHARED'
  );

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: systemPrompt,
      tools,
      messages: currentMessages,
    });

    if (response.stop_reason === 'end_turn') {
      const textBlock = response.content.find((c) => c.type === 'text');
      const reply = textBlock?.type === 'text' ? textBlock.text : '';
      onEvent({ type: 'message', data: { reply, toolsUsed, toolResults } });
      return { reply, toolsUsed, toolResults };
    }

    if (response.stop_reason === 'tool_use') {
      const toolUseBlocks = response.content.filter((c) => c.type === 'tool_use');
      const toolResultContents: Anthropic.ToolResultBlockParam[] = [];

      for (const block of toolUseBlocks) {
        if (block.type !== 'tool_use') continue;

        onEvent({ type: 'tool_start', data: { toolName: block.name, input: block.input } });

        try {
          const result = await executeToolCall(
            block.name,
            block.input as Record<string, unknown>,
            context
          );
          if (!toolsUsed.includes(block.name)) toolsUsed.push(block.name);
          toolResults[block.name] = result;
          onEvent({ type: 'tool_end', data: { toolName: block.name, result } });

          toolResultContents.push({
            type: 'tool_result',
            tool_use_id: block.id,
            content: JSON.stringify(result),
          });
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : '도구 실행 오류';
          onEvent({ type: 'tool_end', data: { toolName: block.name, error: errMsg } });
          toolResultContents.push({
            type: 'tool_result',
            tool_use_id: block.id,
            content: JSON.stringify({ error: errMsg }),
            is_error: true,
          });
        }
      }

      currentMessages = [
        ...currentMessages,
        { role: 'assistant', content: response.content },
        { role: 'user', content: toolResultContents },
      ];
      continue;
    }

    // Unexpected stop reason
    break;
  }

  const reply = '요청을 처리하는 중 문제가 발생했습니다. 다시 시도해주세요.';
  onEvent({ type: 'error', data: { message: '최대 반복 횟수 초과' } });
  return { reply, toolsUsed, toolResults };
}
