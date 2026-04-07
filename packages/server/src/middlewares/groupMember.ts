import { Request, Response, NextFunction } from 'express';
import prisma from '../prisma/client.js';

export async function requireGroupMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { groupId } = req.params;
  const userId = req.user!.userId;

  try {
    const member = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!member) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: '해당 그룹에 접근 권한이 없습니다' } });
      return;
    }

    req.groupMember = member;
    next();
  } catch {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: '서버 오류가 발생했습니다' } });
  }
}
