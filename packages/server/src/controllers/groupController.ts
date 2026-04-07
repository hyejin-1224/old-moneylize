import { Request, Response } from 'express';
import { GroupType, MemberRole } from '@prisma/client';
import * as groupService from '../services/groupService.js';

type AppError = Error & { code?: string; status?: number };

function handleError(res: Response, err: unknown) {
  const e = err as AppError;
  res.status(e.status ?? 500).json({
    error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message },
  });
}

export async function createGroupHandler(req: Request, res: Response) {
  const { name, type } = req.body;
  if (!name) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: '그룹 이름은 필수입니다' } });
    return;
  }
  const groupType: GroupType = type === 'COMPARE' ? 'COMPARE' : 'SHARED';
  try {
    const result = await groupService.createGroup(req.user!.userId, name, groupType);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function listGroupsHandler(req: Request, res: Response) {
  try {
    const result = await groupService.listGroups(req.user!.userId);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function getGroupHandler(req: Request, res: Response) {
  try {
    const result = await groupService.getGroup(req.user!.userId, req.params.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function updateGroupHandler(req: Request, res: Response) {
  const { name } = req.body;
  if (!name) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: '그룹 이름은 필수입니다' } });
    return;
  }
  try {
    const result = await groupService.updateGroup(req.user!.userId, req.params.id, name);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function deleteGroupHandler(req: Request, res: Response) {
  try {
    await groupService.deleteGroup(req.user!.userId, req.params.id);
    res.status(204).send();
  } catch (err) {
    handleError(res, err);
  }
}

export async function inviteMemberHandler(req: Request, res: Response) {
  const { email } = req.body;
  if (!email) {
    res
      .status(400)
      .json({ error: { code: 'BAD_REQUEST', message: '초대할 사용자 이메일은 필수입니다' } });
    return;
  }
  try {
    const result = await groupService.inviteMember(
      req.groupMember!.role,
      req.params.id,
      email
    );
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function listMembersHandler(req: Request, res: Response) {
  try {
    const result = await groupService.listMembers(req.params.id);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function changeRoleHandler(req: Request, res: Response) {
  const { role } = req.body;
  if (!role || !['ADMIN', 'MEMBER'].includes(role)) {
    res
      .status(400)
      .json({ error: { code: 'BAD_REQUEST', message: '역할은 ADMIN 또는 MEMBER여야 합니다' } });
    return;
  }
  try {
    const result = await groupService.changeRole(
      req.user!.userId,
      req.params.id,
      req.params.userId,
      role as MemberRole
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function removeMemberHandler(req: Request, res: Response) {
  try {
    await groupService.removeMember(
      req.groupMember!.role,
      req.params.id,
      req.params.userId
    );
    res.status(204).send();
  } catch (err) {
    handleError(res, err);
  }
}

export async function leaveGroupHandler(req: Request, res: Response) {
  try {
    await groupService.leaveGroup(req.user!.userId, req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    handleError(res, err);
  }
}

export async function updateMemberSettingsHandler(req: Request, res: Response) {
  const { totalVisible } = req.body;
  if (typeof totalVisible !== 'boolean') {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'totalVisible은 boolean이어야 합니다' } });
    return;
  }
  try {
    const result = await groupService.updateMemberSettings(
      req.params.id,
      req.user!.userId,
      totalVisible
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}
