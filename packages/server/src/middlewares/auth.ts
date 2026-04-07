import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { MemberRole } from '@prisma/client';
import prisma from '../prisma/client.js';

export interface AuthPayload {
  userId: string;
  email: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthPayload;
      groupMember?: {
        id: string;
        userId: string;
        groupId: string;
        role: MemberRole;
      };
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: '인증이 필요합니다' } });
    return;
  }

  const token = authHeader.slice(7);
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET not set');

  try {
    const payload = jwt.verify(token, secret) as AuthPayload;
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: { code: 'TOKEN_INVALID', message: '유효하지 않은 토큰입니다' } });
  }
}

/**
 * 그룹 멤버 여부를 확인하고 req.groupMember에 role을 주입한다.
 * @param param - groupId를 읽어올 req.params 키 (기본값: 'id')
 */
export function requireGroupMember(param = 'id') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const groupId = req.params[param];
    const userId = req.user!.userId;

    const member = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!member) {
      res
        .status(403)
        .json({ error: { code: 'FORBIDDEN', message: '해당 그룹에 접근 권한이 없습니다' } });
      return;
    }

    req.groupMember = member;
    next();
  };
}

/**
 * 최소 역할 체크. requireGroupMember 이후에 사용한다.
 * @param roles - 허용할 역할 목록 (예: ['OWNER', 'ADMIN'])
 */
export function requireRole(roles: MemberRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req.groupMember?.role;
    if (!role || !roles.includes(role)) {
      res.status(403).json({ error: { code: 'FORBIDDEN', message: '권한이 없습니다' } });
      return;
    }
    next();
  };
}
