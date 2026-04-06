/**
 * GET /api/export
 * @returns {Promise<Blob>}
 */
export async function exportData() {
  const res = await fetch('/api/export');
  if (!res.ok) throw new Error('내보내기에 실패했습니다.');
  return res.blob();
}

/**
 * POST /api/import
 * @param {object[] | { transactions: object[] }} payload
 * @returns {Promise<{ imported: number, skipped: number, total: number }>}
 */
export async function importData(payload) {
  const res = await fetch('/api/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || '가져오기에 실패했습니다.');
  return json.data;
}
