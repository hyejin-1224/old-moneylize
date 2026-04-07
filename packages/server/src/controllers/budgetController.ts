import { Request, Response } from 'express';
import * as budgetService from '../services/budgetService.js';
import prisma from '../prisma/client.js';

async function getGroupType(groupId: string) {
  const group = await prisma.group.findUnique({ where: { id: groupId }, select: { type: true } });
  return group?.type ?? 'SHARED';
}

type AppError = Error & { code?: string; status?: number };

function handleError(res: Response, err: unknown) {
  const e = err as AppError;
  res.status(e.status ?? 500).json({
    error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message },
  });
}

export async function listBudgetsHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
  try {
    const groupType = await getGroupType(groupId);
    const userId = groupType === 'COMPARE' ? req.user!.userId : undefined;
    const budgets = await budgetService.listBudgets(groupId, year, month, userId);
    res.json({ success: true, data: { budgets } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function upsertBudgetHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const { year, month, categoryId, amount } = req.body;
  if (!year || !month || amount === undefined) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'year, month, amount는 필수입니다' } });
    return;
  }
  try {
    const groupType = await getGroupType(groupId);
    const userId = groupType === 'COMPARE' ? req.user!.userId : null;
    const { budget, created } = await budgetService.upsertBudget(groupId, {
      year: Number(year),
      month: Number(month),
      categoryId: categoryId ?? null,
      amount: Number(amount),
      userId,
    });
    res.status(created ? 201 : 200).json({ success: true, data: { budget } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function updateBudgetHandler(req: Request, res: Response) {
  const { groupId, id } = req.params;
  const { amount } = req.body;
  if (amount === undefined) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'amount는 필수입니다' } });
    return;
  }
  try {
    const budget = await budgetService.updateBudget(groupId, id, Number(amount));
    res.json({ success: true, data: { budget } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function deleteBudgetHandler(req: Request, res: Response) {
  const { groupId, id } = req.params;
  try {
    await budgetService.deleteBudget(groupId, id);
    res.status(204).send();
  } catch (err) {
    handleError(res, err);
  }
}

export async function getBudgetStatusHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const year = parseInt(req.query.year as string) || new Date().getFullYear();
  const month = parseInt(req.query.month as string) || new Date().getMonth() + 1;
  try {
    const groupType = await getGroupType(groupId);
    const userId = groupType === 'COMPARE' ? req.user!.userId : undefined;
    const status = await budgetService.getBudgetStatus(groupId, year, month, userId);
    res.json({ success: true, data: status });
  } catch (err) {
    handleError(res, err);
  }
}

export async function copyPrevMonthHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const { year, month } = req.body;
  if (!year || !month) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'year, month는 필수입니다' } });
    return;
  }
  try {
    const groupType = await getGroupType(groupId);
    const userId = groupType === 'COMPARE' ? req.user!.userId : undefined;
    const result = await budgetService.copyPrevMonthBudgets(groupId, Number(year), Number(month), userId);
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}
