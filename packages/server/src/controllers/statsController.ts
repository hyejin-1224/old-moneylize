import { Request, Response } from 'express';
import * as statsService from '../services/statsService.js';
import { TransactionType } from '@prisma/client';
import prisma from '../prisma/client.js';

async function getUserIdFilter(groupId: string, req: Request): Promise<string | undefined> {
  const group = await prisma.group.findUnique({ where: { id: groupId }, select: { type: true } });
  return group?.type === 'COMPARE' ? req.user!.userId : undefined;
}

type AppError = Error & { code?: string; status?: number };

function handleError(res: Response, err: unknown) {
  const e = err as AppError;
  res.status(e.status ?? 500).json({
    error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message },
  });
}

export async function monthlySummaryHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
  try {
    const userId = await getUserIdFilter(groupId, req);
    const data = await statsService.getMonthlySummary(groupId, year, month, userId);
    res.json({ success: true, data });
  } catch (err) {
    handleError(res, err);
  }
}

export async function categoryStatsHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
  const type = (req.query.type as TransactionType) || 'EXPENSE';
  try {
    const userId = await getUserIdFilter(groupId, req);
    const data = await statsService.getCategoryStats(groupId, year, month, type, userId);
    res.json({ success: true, data });
  } catch (err) {
    handleError(res, err);
  }
}

export async function trendHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const months = Math.min(24, Math.max(1, parseInt(req.query.months as string) || 6));
  try {
    const userId = await getUserIdFilter(groupId, req);
    const data = await statsService.getTrend(groupId, months, userId);
    res.json({ success: true, data });
  } catch (err) {
    handleError(res, err);
  }
}

export async function memberStatsHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
  try {
    const data = await statsService.getMemberStats(groupId, year, month);
    res.json({ success: true, data });
  } catch (err) {
    handleError(res, err);
  }
}

export async function compareStatsHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
  try {
    const data = await statsService.getCompareStats(groupId, year, month);
    res.json({ success: true, data });
  } catch (err) {
    handleError(res, err);
  }
}
