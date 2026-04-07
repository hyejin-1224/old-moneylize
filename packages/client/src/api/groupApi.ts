import api from './authApi.js';

export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type GroupType = 'SHARED' | 'COMPARE';

export interface GroupMember {
  id: string;
  userId: string;
  groupId: string;
  role: MemberRole;
  totalVisible: boolean;
  joinedAt: string;
  user: { id: string; email: string; name: string };
}

export interface Group {
  id: string;
  name: string;
  type: GroupType;
  ownerId: string;
  createdAt: string;
  members: GroupMember[];
}

export interface CompareMemberStat {
  user: { id: string; name: string };
  totalExpense: number | null;
  totalVisible: boolean;
  byCategory: { category: string; amount: number; percentage: number }[];
}

export interface CompareStats {
  month: string;
  members: CompareMemberStat[];
  groupAverage: {
    totalExpense: number;
    byCategory: { category: string; amount: number; percentage: number }[];
  };
}

export async function createGroup(name: string, type: GroupType = 'SHARED') {
  const { data } = await api.post<{ success: boolean; data: { group: Group } }>('/groups', { name, type });
  return data.data;
}

export async function listGroups() {
  const { data } = await api.get<{ success: boolean; data: { groups: Group[] } }>('/groups');
  return data.data;
}

export async function getGroup(id: string) {
  const { data } = await api.get<{ success: boolean; data: { group: Group } }>(`/groups/${id}`);
  return data.data;
}

export async function updateGroup(id: string, name: string) {
  const { data } = await api.put<{ success: boolean; data: { group: Group } }>(`/groups/${id}`, {
    name,
  });
  return data.data;
}

export async function deleteGroup(id: string) {
  await api.delete(`/groups/${id}`);
}

export async function listMembers(groupId: string) {
  const { data } = await api.get<{ success: boolean; data: { members: GroupMember[] } }>(
    `/groups/${groupId}/members`
  );
  return data.data;
}

export async function inviteMember(groupId: string, email: string) {
  const { data } = await api.post<{ success: boolean; data: { member: GroupMember } }>(
    `/groups/${groupId}/members`,
    { email }
  );
  return data.data;
}

export async function changeRole(groupId: string, userId: string, role: 'ADMIN' | 'MEMBER') {
  const { data } = await api.put<{ success: boolean; data: { member: GroupMember } }>(
    `/groups/${groupId}/members/${userId}/role`,
    { role }
  );
  return data.data;
}

export async function removeMember(groupId: string, userId: string) {
  await api.delete(`/groups/${groupId}/members/${userId}`);
}

export async function leaveGroup(groupId: string) {
  await api.delete(`/groups/${groupId}/members/me`);
}

export async function updateMemberSettings(groupId: string, totalVisible: boolean) {
  const { data } = await api.put<{ success: boolean; data: { member: GroupMember } }>(
    `/groups/${groupId}/members/me/settings`,
    { totalVisible }
  );
  return data.data;
}

export async function getCompareStats(groupId: string, year: number, month: number) {
  const { data } = await api.get<{ success: boolean; data: CompareStats }>(
    `/groups/${groupId}/stats/compare`,
    { params: { year, month } }
  );
  return data.data;
}
