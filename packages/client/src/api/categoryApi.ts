import api from './authApi.js';

export interface Category {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  icon: string | null;
  isDefault: boolean;
  groupId: string | null;
  createdAt: string;
}

export async function listCategories(groupId: string, type?: 'INCOME' | 'EXPENSE') {
  const params = type ? { type } : {};
  const { data } = await api.get<{ success: boolean; data: { categories: Category[] } }>(
    `/groups/${groupId}/categories`,
    { params }
  );
  return data.data;
}

export async function createCategory(
  groupId: string,
  payload: { name: string; type: 'INCOME' | 'EXPENSE'; icon?: string }
) {
  const { data } = await api.post<{ success: boolean; data: { category: Category } }>(
    `/groups/${groupId}/categories`,
    payload
  );
  return data.data;
}

export async function updateCategory(
  groupId: string,
  categoryId: string,
  payload: { name?: string; icon?: string }
) {
  const { data } = await api.put<{ success: boolean; data: { category: Category } }>(
    `/groups/${groupId}/categories/${categoryId}`,
    payload
  );
  return data.data;
}

export async function deleteCategory(groupId: string, categoryId: string) {
  await api.delete(`/groups/${groupId}/categories/${categoryId}`);
}
