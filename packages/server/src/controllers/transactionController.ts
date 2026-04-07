import { Request, Response } from 'express';
import * as transactionService from '../services/transactionService.js';
import { TransactionType } from '@prisma/client';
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

export async function createTransactionHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const userId = req.user!.userId;
  const { type, amount, categoryId, date, memo } = req.body;

  if (!type || amount === undefined || !categoryId || !date) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'type, amount, categoryId, date는 필수입니다' } });
    return;
  }
  if (!['INCOME', 'EXPENSE'].includes(type)) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'type은 INCOME 또는 EXPENSE여야 합니다' } });
    return;
  }

  try {
    const transaction = await transactionService.createTransaction(userId, groupId, {
      type: type as TransactionType,
      amount: Number(amount),
      categoryId,
      date,
      memo,
    });
    res.status(201).json({ success: true, data: { transaction } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function listTransactionsHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const { startDate, endDate, type, categoryId } = req.query;
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));

  try {
    const groupType = await getGroupType(groupId);
    const userId = groupType === 'COMPARE' ? req.user!.userId : undefined;

    const result = await transactionService.listTransactions(groupId, {
      startDate: startDate as string | undefined,
      endDate: endDate as string | undefined,
      type: type as TransactionType | undefined,
      categoryId: categoryId as string | undefined,
      userId,
      page,
      limit,
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
}

export async function getTransactionHandler(req: Request, res: Response) {
  const { groupId, transactionId } = req.params;
  try {
    const transaction = await transactionService.getTransaction(groupId, transactionId);
    res.status(200).json({ success: true, data: { transaction } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function updateTransactionHandler(req: Request, res: Response) {
  const { groupId, transactionId } = req.params;
  const { type, amount, categoryId, date, memo } = req.body;

  if (type && !['INCOME', 'EXPENSE'].includes(type)) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'type은 INCOME 또는 EXPENSE여야 합니다' } });
    return;
  }

  try {
    const groupType = await getGroupType(groupId);
    const actorUserId = groupType === 'COMPARE' ? req.user!.userId : undefined;

    const transaction = await transactionService.updateTransaction(
      groupId,
      transactionId,
      {
        type: type as TransactionType | undefined,
        amount: amount !== undefined ? Number(amount) : undefined,
        categoryId,
        date,
        memo,
      },
      actorUserId
    );
    res.status(200).json({ success: true, data: { transaction } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function deleteTransactionHandler(req: Request, res: Response) {
  const { groupId, transactionId } = req.params;
  try {
    const groupType = await getGroupType(groupId);
    const actorUserId = groupType === 'COMPARE' ? req.user!.userId : undefined;

    await transactionService.deleteTransaction(groupId, transactionId, actorUserId);
    res.status(204).send();
  } catch (err) {
    handleError(res, err);
  }
}
