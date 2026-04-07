import { Request, Response } from 'express';
import * as authService from '../services/authService.js';

type AppError = Error & { code?: string; status?: number };

function handleError(res: Response, err: unknown) {
  const e = err as AppError;
  res.status(e.status ?? 500).json({
    error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message },
  });
}

export async function registerHandler(req: Request, res: Response) {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: '이메일, 비밀번호, 이름은 필수입니다' } });
    return;
  }
  try {
    const result = await authService.register(email, password, name);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function loginHandler(req: Request, res: Response) {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: '이메일과 비밀번호는 필수입니다' } });
    return;
  }
  try {
    const result = await authService.login(email, password);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export function refreshHandler(req: Request, res: Response) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'refreshToken은 필수입니다' } });
    return;
  }
  try {
    const result = authService.refresh(refreshToken);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function meHandler(req: Request, res: Response) {
  try {
    const result = await authService.getMe(req.user!.userId);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}
