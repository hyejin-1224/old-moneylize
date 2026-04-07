import api from './authApi.js';

export interface MonthlySummary {
  year: number;
  month: number;
  income: number;
  expense: number;
  balance: number;
  transactionCount: number;
}

export interface CategoryStatItem {
  category: { id: string; name: string; icon: string | null };
  amount: number;
  percentage: number;
  count: number;
}

export interface CategoryStats {
  items: CategoryStatItem[];
  total: number;
}

export interface TrendItem {
  year: number;
  month: number;
  income: number;
  expense: number;
}

export interface MemberStatItem {
  user: { id: string; name: string };
  amount: number;
  count: number;
}

export async function getMonthlySummary(groupId: string, year: number, month: number): Promise<MonthlySummary> {
  const { data } = await api.get<{ success: boolean; data: MonthlySummary }>(
    `/groups/${groupId}/stats/monthly`,
    { params: { year, month } }
  );
  return data.data;
}

export async function getCategoryStats(
  groupId: string,
  year: number,
  month: number,
  type: 'INCOME' | 'EXPENSE' = 'EXPENSE'
): Promise<CategoryStats> {
  const { data } = await api.get<{ success: boolean; data: CategoryStats }>(
    `/groups/${groupId}/stats/category`,
    { params: { year, month, type } }
  );
  return data.data;
}

export async function getTrend(groupId: string, months: number = 6): Promise<{ data: TrendItem[] }> {
  const { data } = await api.get<{ success: boolean; data: { data: TrendItem[] } }>(
    `/groups/${groupId}/stats/trend`,
    { params: { months } }
  );
  return data.data;
}

export async function getMemberStats(
  groupId: string,
  year: number,
  month: number
): Promise<{ items: MemberStatItem[] }> {
  const { data } = await api.get<{ success: boolean; data: { items: MemberStatItem[] } }>(
    `/groups/${groupId}/stats/members`,
    { params: { year, month } }
  );
  return data.data;
}
