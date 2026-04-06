/**
 * POST /api/chat
 * @param {string} message
 * @param {{ maxRounds?: number }} options
 * @returns {Promise<{ reply: string, toolsUsed: string[], usage: object }>}
 */
export async function sendMessage(message, { maxRounds } = {}) {
  const body = { message };
  if (maxRounds !== undefined) body.maxRounds = maxRounds;

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const json = await res.json();
  if (!json.success) throw new Error(json.error || '채팅 오류가 발생했습니다.');
  return json.data;
}
