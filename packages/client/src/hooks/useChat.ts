import { useState, useCallback, useRef, useEffect } from 'react';
import { sendChatMessage, getChatHistory } from '../api/chatApi.js';
import type { ChatHistoryMessage } from '../api/chatApi.js';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolsUsed: string[];
  toolResults: Record<string, unknown>;
  isStreaming?: boolean;
  createdAt: string;
}

export function useChat(groupId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTools, setActiveTools] = useState<string[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!groupId) return;
    getChatHistory(groupId, 20)
      .then((history: ChatHistoryMessage[]) => {
        setMessages(
          history.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            toolsUsed: m.toolsUsed,
            toolResults: (m.metadata as Record<string, unknown>) ?? {},
            createdAt: m.createdAt,
          }))
        );
        setHistoryLoaded(true);
      })
      .catch(() => setHistoryLoaded(true));
  }, [groupId]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: text,
        toolsUsed: [],
        toolResults: {},
        createdAt: new Date().toISOString(),
      };

      const assistantMsgId = `assistant-${Date.now()}`;
      const assistantMsg: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        toolsUsed: [],
        toolResults: {},
        isStreaming: true,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setInput('');
      setIsLoading(true);
      setActiveTools([]);

      abortRef.current = new AbortController();

      try {
        await sendChatMessage(
          groupId,
          text,
          (event) => {
            if (event.type === 'tool_start') {
              const d = event.data as { toolName: string };
              setActiveTools((prev) => [...prev, d.toolName]);
            } else if (event.type === 'tool_end') {
              const d = event.data as { toolName: string };
              setActiveTools((prev) => prev.filter((t) => t !== d.toolName));
            } else if (event.type === 'message') {
              const d = event.data as {
                reply: string;
                toolsUsed: string[];
                toolResults: Record<string, unknown>;
              };
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: d.reply,
                        toolsUsed: d.toolsUsed,
                        toolResults: d.toolResults,
                        isStreaming: false,
                      }
                    : m
                )
              );
            } else if (event.type === 'error') {
              const d = event.data as { message: string };
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: `오류: ${d.message}`, isStreaming: false }
                    : m
                )
              );
            }
          },
          abortRef.current.signal
        );
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? { ...m, content: '요청 처리 중 오류가 발생했습니다.', isStreaming: false }
                : m
            )
          );
        }
      } finally {
        setIsLoading(false);
        setActiveTools([]);
        abortRef.current = null;
      }
    },
    [groupId, isLoading]
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { messages, input, setInput, sendMessage, isLoading, activeTools, historyLoaded, abort };
}
