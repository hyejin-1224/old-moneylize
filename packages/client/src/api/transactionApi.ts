import api from './authApi.js';
import type { Category } from './categoryApi.js';

export interface Transaction {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  category: Pick<Category, 'id' | 'name' | 'icon'>;
  user: { id: string; name: string };
  groupId: string;
  date: string;
  memo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ListTransactionsParams {
  startDate?: string;
  endDate?: string;
  type?: 'INCOME' | 'EXPENSE';
  categoryId?: string;
  page?: number;
  limit?: number;
}

export async function listTransactions(groupId: string, params: ListTransactionsParams = {}) {
  const { data } = await api.get<{
    success: boolean;
    data: { data: Transaction[]; pagination: Pagination };
  }>(`/groups/${groupId}/transactions`, { params });
  return data.data;
}

export async function getTransaction(groupId: string, transactionId: string) {
  const { data } = await api.get<{ success: boolean; data: { transaction: Transaction } }>(
    `/groups/${groupId}/transactions/${transactionId}`
  );
  return data.data;
}

export async function createTransaction(
  groupId: string,
  payload: {
    type: 'INCOME' | 'EXPENSE';
    amount: number;
    categoryId: string;
    date: string;
    memo?: string;
  }
) {
  const { data } = await api.post<{ success: boolean; data: { transaction: Transaction } }>(
    `/groups/${groupId}/transactions`,
    payload
  );
  return data.data;
}

export async function updateTransaction(
  groupId: string,
  transactionId: string,
  payload: {
    type?: 'INCOME' | 'EXPENSE';
    amount?: number;
    categoryId?: string;
    date?: string;
    memo?: string;
  }
) {
  const { data } = await api.put<{ success: boolean; data: { transaction: Transaction } }>(
    `/groups/${groupId}/transactions/${transactionId}`,
    payload
  );
  return data.data;
}

export async function deleteTransaction(groupId: string, transactionId: string) {
  await api.delete(`/groups/${groupId}/transactions/${transactionId}`);
}
