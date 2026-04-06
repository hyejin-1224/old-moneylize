/**
 * GET /api/dashboard/:month
 * @param {string} month - YY/MM 형식 (예: 25/04)
 * @returns {Promise<object>}
 */
export async function getDashboard(month) {
  const res = await fetch(`/api/dashboard/${encodeURIComponent(month)}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || '대시보드 데이터를 불러오지 못했습니다.');
  return json.data;
}
