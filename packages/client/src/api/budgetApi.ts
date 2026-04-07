import api from './authApi.js';

export interface Budget {
  id: string;
  groupId: string;
  year: number;
  month: number;
  categoryId: string | null;
  amount: number;
  category: { id: string; name: string; icon: string | null } | null;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetStatusTotal {
  budget: number;
  spent: number;
  remaining: number;
  percentage: number;
}

export interface BudgetStatusCategory {
  category: { id: string; name: string; icon: string | null } | null;
  budget: number;
  spent: number;
  remaining: number;
  percentage: number;
  isOver: boolean;
  noBudget: boolean;
}

export interface BudgetStatus {
  total: BudgetStatusTotal;
  categories: BudgetStatusCategory[];
}

export async function listBudgets(groupId: string, year: number, month: number): Promise<Budget[]> {
  const { data } = await api.get<{ success: boolean; data: { budgets: Budget[] } }>(
    `/groups/${groupId}/budgets`,
    { params: { year, month } }
  );
  return data.data.budgets;
}

export async function getBudgetStatus(groupId: string, year: number, month: number): Promise<BudgetStatus> {
  const { data } = await api.get<{ success: boolean; data: BudgetStatus }>(
    `/groups/${groupId}/budgets/status`,
    { params: { year, month } }
  );
  return data.data;
}

export async function upsertBudget(
  groupId: string,
  payload: { year: number; month: number; categoryId?: string | null; amount: number }
): Promise<Budget> {
  const { data } = await api.post<{ success: boolean; data: { budget: Budget } }>(
    `/groups/${groupId}/budgets`,
    payload
  );
  return data.data.budget;
}

export async function updateBudget(groupId: string, id: string, amount: number): Promise<Budget> {
  const { data } = await api.put<{ success: boolean; data: { budget: Budget } }>(
    `/groups/${groupId}/budgets/${id}`,
    { amount }
  );
  return data.data.budget;
}

export async function deleteBudget(groupId: string, id: string): Promise<void> {
  await api.delete(`/groups/${groupId}/budgets/${id}`);
}

export async function copyPrevMonth(
  groupId: string,
  year: number,
  month: number
): Promise<{ copied: number }> {
  const { data } = await api.post<{ success: boolean; data: { copied: number } }>(
    `/groups/${groupId}/budgets/copy-prev`,
    { year, month }
  );
  return data.data;
}
