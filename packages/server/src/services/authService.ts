import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../prisma/client.js';
import { AuthPayload } from '../middlewares/auth.js';

const SALT_ROUNDS = 10;

function signTokens(payload: AuthPayload) {
  const accessSecret = process.env.JWT_ACCESS_SECRET!;
  const refreshSecret = process.env.JWT_REFRESH_SECRET!;
  const accessExpiresIn = (process.env.JWT_ACCESS_EXPIRES_IN ?? '15m') as jwt.SignOptions['expiresIn'];
  const refreshExpiresIn = (process.env.JWT_REFRESH_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn'];

  return {
    accessToken: jwt.sign(payload, accessSecret, { expiresIn: accessExpiresIn }),
    refreshToken: jwt.sign(payload, refreshSecret, { expiresIn: refreshExpiresIn }),
  };
}

export async function register(email: string, password: string, name: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    const err = new Error('이미 사용 중인 이메일입니다') as Error & { code: string; status: number };
    err.code = 'EMAIL_CONFLICT';
    err.status = 409;
    throw err;
  }

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: { email, password: hashed, name },
    select: { id: true, email: true, name: true, createdAt: true },
  });

  const token = signTokens({ userId: user.id, email: user.email });
  return { user, token };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const err = new Error('이메일 또는 비밀번호가 올바르지 않습니다') as Error & { code: string; status: number };
    err.code = 'INVALID_CREDENTIALS';
    err.status = 401;
    throw err;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    const err = new Error('이메일 또는 비밀번호가 올바르지 않습니다') as Error & { code: string; status: number };
    err.code = 'INVALID_CREDENTIALS';
    err.status = 401;
    throw err;
  }

  const token = signTokens({ userId: user.id, email: user.email });
  return { token };
}

export function refresh(refreshToken: string) {
  const secret = process.env.JWT_REFRESH_SECRET!;
  let payload: AuthPayload;
  try {
    payload = jwt.verify(refreshToken, secret) as AuthPayload;
  } catch {
    const err = new Error('유효하지 않은 refresh token입니다') as Error & { code: string; status: number };
    err.code = 'TOKEN_INVALID';
    err.status = 401;
    throw err;
  }

  const tokens = signTokens({ userId: payload.userId, email: payload.email });
  return { token: tokens };
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, createdAt: true },
  });
  if (!user) {
    const err = new Error('사용자를 찾을 수 없습니다') as Error & { code: string; status: number };
    err.code = 'USER_NOT_FOUND';
    err.status = 404;
    throw err;
  }
  return { user };
}
