import { GroupType, MemberRole } from '@prisma/client';
import prisma from '../prisma/client.js';

function forbidden(msg: string): Error & { code: string; status: number } {
  const err = new Error(msg) as Error & { code: string; status: number };
  err.code = 'FORBIDDEN';
  err.status = 403;
  return err;
}

function notFound(msg: string): Error & { code: string; status: number } {
  const err = new Error(msg) as Error & { code: string; status: number };
  err.code = 'NOT_FOUND';
  err.status = 404;
  return err;
}

function badRequest(msg: string, code = 'BAD_REQUEST'): Error & { code: string; status: number } {
  const err = new Error(msg) as Error & { code: string; status: number };
  err.code = code;
  err.status = 400;
  return err;
}

const MEMBER_INCLUDE = {
  include: { user: { select: { id: true, email: true, name: true } } },
} as const;

const GROUP_INCLUDE = {
  include: {
    members: { include: { user: { select: { id: true, email: true, name: true } } } },
  },
} as const;

export async function createGroup(userId: string, name: string, type: GroupType = 'SHARED') {
  if (type !== 'SHARED' && type !== 'COMPARE') {
    throw badRequest('그룹 유형은 SHARED 또는 COMPARE여야 합니다');
  }
  const group = await prisma.group.create({
    data: {
      name,
      type,
      ownerId: userId,
      members: {
        create: { userId, role: 'OWNER' },
      },
    },
    ...GROUP_INCLUDE,
  });
  return { group };
}

export async function listGroups(userId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { userId },
    include: {
      group: GROUP_INCLUDE,
    },
  });
  return { groups: memberships.map((m) => m.group) };
}

export async function getGroup(userId: string, groupId: string) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    ...GROUP_INCLUDE,
  });
  if (!group) throw notFound('그룹을 찾을 수 없습니다');

  const isMember = group.members.some((m) => m.userId === userId);
  if (!isMember) throw forbidden('해당 그룹에 접근 권한이 없습니다');

  return { group };
}

export async function updateGroup(userId: string, groupId: string, name: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) throw notFound('그룹을 찾을 수 없습니다');
  if (group.ownerId !== userId) throw forbidden('그룹 OWNER만 수정할 수 있습니다');

  const updated = await prisma.group.update({
    where: { id: groupId },
    data: { name },
    ...GROUP_INCLUDE,
  });
  return { group: updated };
}

export async function updateMemberSettings(
  groupId: string,
  userId: string,
  totalVisible: boolean
) {
  const member = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!member) throw notFound('그룹 멤버가 아닙니다');

  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) throw notFound('그룹을 찾을 수 없습니다');
  if (group.type !== 'COMPARE') {
    throw badRequest('공개 설정은 비교형(COMPARE) 그룹에서만 사용할 수 있습니다');
  }

  const updated = await prisma.groupMember.update({
    where: { groupId_userId: { groupId, userId } },
    data: { totalVisible },
    include: { user: { select: { id: true, email: true, name: true } } },
  });
  return { member: updated };
}

export async function deleteGroup(userId: string, groupId: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) throw notFound('그룹을 찾을 수 없습니다');
  if (group.ownerId !== userId) throw forbidden('그룹 OWNER만 삭제할 수 있습니다');

  await prisma.group.delete({ where: { id: groupId } });
}

export async function inviteMember(
  actorRole: MemberRole,
  groupId: string,
  inviteeEmail: string
) {
  if (actorRole !== 'OWNER' && actorRole !== 'ADMIN') {
    throw forbidden('OWNER 또는 ADMIN만 멤버를 초대할 수 있습니다');
  }

  const invitee = await prisma.user.findUnique({ where: { email: inviteeEmail } });
  if (!invitee) throw notFound('초대할 사용자를 찾을 수 없습니다');

  const existing = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: invitee.id } },
  });
  if (existing) {
    throw badRequest('이미 그룹 멤버입니다', 'ALREADY_MEMBER');
  }

  const member = await prisma.groupMember.create({
    data: { groupId, userId: invitee.id, role: 'MEMBER' },
    ...MEMBER_INCLUDE,
  });
  return { member };
}

export async function listMembers(groupId: string) {
  const members = await prisma.groupMember.findMany({
    where: { groupId },
    include: { user: { select: { id: true, email: true, name: true } } },
    orderBy: { joinedAt: 'asc' },
  });
  return { members };
}

export async function changeRole(
  actorUserId: string,
  groupId: string,
  targetUserId: string,
  newRole: MemberRole
) {
  if (newRole === 'OWNER') {
    throw badRequest('소유권 이전은 지원하지 않습니다');
  }

  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) throw notFound('그룹을 찾을 수 없습니다');
  if (group.ownerId !== actorUserId) throw forbidden('OWNER만 역할을 변경할 수 있습니다');
  if (actorUserId === targetUserId) throw badRequest('자신의 역할은 변경할 수 없습니다');

  const target = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });
  if (!target) throw notFound('해당 멤버를 찾을 수 없습니다');
  if (target.role === 'OWNER') throw forbidden('OWNER의 역할은 변경할 수 없습니다');

  const updated = await prisma.groupMember.update({
    where: { groupId_userId: { groupId, userId: targetUserId } },
    data: { role: newRole },
    ...MEMBER_INCLUDE,
  });
  return { member: updated };
}

export async function removeMember(
  actorRole: MemberRole,
  groupId: string,
  targetUserId: string
) {
  const target = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });
  if (!target) throw notFound('해당 멤버를 찾을 수 없습니다');

  if (target.role === 'OWNER') {
    throw badRequest('OWNER는 강제 퇴장시킬 수 없습니다', 'CANNOT_REMOVE_OWNER');
  }

  if (actorRole === 'ADMIN' && target.role !== 'MEMBER') {
    throw forbidden('ADMIN은 MEMBER만 퇴장시킬 수 있습니다');
  }

  await prisma.groupMember.delete({
    where: { groupId_userId: { groupId, userId: targetUserId } },
  });
}

export async function leaveGroup(userId: string, groupId: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId } });
  if (!group) throw notFound('그룹을 찾을 수 없습니다');

  if (group.ownerId === userId) {
    throw badRequest('그룹 소유자는 소유권을 이전한 후 탈퇴할 수 있습니다', 'OWNER_CANNOT_LEAVE');
  }

  const member = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
  if (!member) throw notFound('그룹 멤버가 아닙니다');

  await prisma.groupMember.delete({ where: { groupId_userId: { groupId, userId } } });
}
