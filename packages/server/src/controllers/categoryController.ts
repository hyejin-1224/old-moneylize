import { Request, Response } from 'express';
import * as categoryService from '../services/categoryService.js';
import { TransactionType } from '@prisma/client';

type AppError = Error & { code?: string; status?: number };

function handleError(res: Response, err: unknown) {
  const e = err as AppError;
  res.status(e.status ?? 500).json({
    error: { code: e.code ?? 'INTERNAL_ERROR', message: e.message },
  });
}

export async function listCategoriesHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const type = req.query.type as TransactionType | undefined;
  try {
    const categories = await categoryService.listCategories(groupId, type);
    res.status(200).json({ success: true, data: { categories } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function createCategoryHandler(req: Request, res: Response) {
  const { groupId } = req.params;
  const { name, type, icon } = req.body;
  if (!name || !type) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: '이름과 타입은 필수입니다' } });
    return;
  }
  if (!['INCOME', 'EXPENSE'].includes(type)) {
    res.status(400).json({ error: { code: 'BAD_REQUEST', message: '타입은 INCOME 또는 EXPENSE여야 합니다' } });
    return;
  }
  try {
    const category = await categoryService.createCategory(groupId, { name, type, icon });
    res.status(201).json({ success: true, data: { category } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function updateCategoryHandler(req: Request, res: Response) {
  const { groupId, categoryId } = req.params;
  const { name, icon } = req.body;
  try {
    const category = await categoryService.updateCategory(groupId, categoryId, { name, icon });
    res.status(200).json({ success: true, data: { category } });
  } catch (err) {
    handleError(res, err);
  }
}

export async function deleteCategoryHandler(req: Request, res: Response) {
  const { groupId, categoryId } = req.params;
  try {
    await categoryService.deleteCategory(groupId, categoryId);
    res.status(204).send();
  } catch (err) {
    handleError(res, err);
  }
}
