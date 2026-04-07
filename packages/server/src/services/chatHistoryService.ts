import prisma from '../prisma/client.js';
import type Anthropic from '@anthropic-ai/sdk';

const HISTORY_LIMIT = 20;

export async function saveMessage(params: {
  groupId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  toolsUsed?: string[];
  metadata?: Record<string, unknown>;
}) {
  return prisma.chatMessage.create({
    data: {
      groupId: params.groupId,
      userId: params.userId,
      role: params.role,
      content: params.content,
      toolsUsed: params.toolsUsed ?? [],
      metadata: params.metadata ? (params.metadata as object) : undefined,
    },
  });
}

export async function getHistory(groupId: string, limit = HISTORY_LIMIT) {
  const messages = await prisma.chatMessage.findMany({
    where: { groupId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { user: { select: { id: true, name: true } } },
  });
  return messages.reverse();
}

export async function buildConversationMessages(
  groupId: string
): Promise<Anthropic.MessageParam[]> {
  const history = await getHistory(groupId);
  return history.map((msg) => ({
    role: msg.role as 'user' | 'assistant',
    content: msg.content,
  }));
}
