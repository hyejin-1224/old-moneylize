const BASE_URL = '/api/v1';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('accessToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export interface SSEEvent {
  type: 'tool_start' | 'tool_end' | 'message' | 'error' | 'done';
  data: unknown;
}

export interface ChatHistoryMessage {
  id: string;
  groupId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  toolsUsed: string[];
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user: { id: string; name: string };
}

export async function sendChatMessage(
  groupId: string,
  message: string,
  onEvent: (event: SSEEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(`${BASE_URL}/groups/${groupId}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
    },
    body: JSON.stringify({ message }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    let eventType = '';
    for (const line of lines) {
      if (line.startsWith('event: ')) {
        eventType = line.slice(7).trim();
      } else if (line.startsWith('data: ')) {
        const rawData = line.slice(6).trim();
        try {
          const data = JSON.parse(rawData);
          onEvent({ type: eventType as SSEEvent['type'], data });
        } catch {
          // ignore malformed JSON
        }
        eventType = '';
      }
    }
  }
}

export async function getChatHistory(
  groupId: string,
  limit = 20
): Promise<ChatHistoryMessage[]> {
  const response = await fetch(
    `${BASE_URL}/groups/${groupId}/chat/history?limit=${limit}`,
    { headers: getAuthHeader() }
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const json = await response.json() as { success: boolean; data: { messages: ChatHistoryMessage[] } };
  return json.data.messages;
}
