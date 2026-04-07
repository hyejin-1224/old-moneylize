import { Request, Response } from 'express';
import { runAgent } from '../services/agent.js';
import * as chatHistoryService from '../services/chatHistoryService.js';
import prisma from '../prisma/client.js';

export async function sendMessageHandler(req: Request, res: Response): Promise<void> {
  const { groupId } = req.params;
  const userId = req.user!.userId;
  const { message } = req.body as { message: string };

  if (!message?.trim()) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: '메시지를 입력해주세요' } });
    return;
  }

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  function sendEvent(event: string, data: unknown) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  try {
    // Save user message
    await chatHistoryService.saveMessage({ groupId, userId, role: 'user', content: message });

    // Build conversation history including the message just saved (latest user message is the last entry)
    const history = await chatHistoryService.buildConversationMessages(groupId);

    const group = await prisma.group.findUnique({ where: { id: groupId }, select: { type: true } });
    const groupType = group?.type ?? 'SHARED';

    const result = await runAgent(history, { userId, groupId, groupType }, (agentEvent) => {
      if (agentEvent.type === 'tool_start') {
        sendEvent('tool_start', agentEvent.data);
      } else if (agentEvent.type === 'tool_end') {
        sendEvent('tool_end', agentEvent.data);
      } else if (agentEvent.type === 'error') {
        sendEvent('error', agentEvent.data);
      }
    });

    // Save assistant reply
    await chatHistoryService.saveMessage({
      groupId,
      userId,
      role: 'assistant',
      content: result.reply,
      toolsUsed: result.toolsUsed,
      metadata: result.toolResults as Record<string, unknown>,
    });

    sendEvent('message', {
      reply: result.reply,
      toolsUsed: result.toolsUsed,
      toolResults: result.toolResults,
    });
    sendEvent('done', {});
  } catch (err) {
    const message = err instanceof Error ? err.message : '서버 오류가 발생했습니다';
    sendEvent('error', { message });
    sendEvent('done', {});
  } finally {
    res.end();
  }
}

export async function getHistoryHandler(req: Request, res: Response): Promise<void> {
  const { groupId } = req.params;
  const limit = Number(req.query.limit) || 20;

  try {
    const messages = await chatHistoryService.getHistory(groupId, limit);
    res.json({ success: true, data: { messages } });
  } catch {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: '서버 오류가 발생했습니다' } });
  }
}
