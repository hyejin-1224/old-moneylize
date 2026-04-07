import prisma from '../prisma/client.js';
import { TransactionType } from '@prisma/client';

type AppError = Error & { code: string; status: number };

function appError(msg: string, code: string, status: number): AppError {
  const err = new Error(msg) as AppError;
  err.code = code;
  err.status = status;
  return err;
}

export async function listCategories(groupId: string, type?: TransactionType) {
  return prisma.category.findMany({
    where: {
      OR: [
        { isDefault: true, groupId: null },
        { groupId },
      ],
      ...(type && { type }),
    },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  });
}

export async function createCategory(
  groupId: string,
  data: { name: string; type: TransactionType; icon?: string }
) {
  return prisma.category.create({
    data: { ...data, groupId, isDefault: false },
  });
}

export async function updateCategory(
  groupId: string,
  categoryId: string,
  data: { name?: string; icon?: string }
) {
  const cat = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!cat) throw appError('카테고리를 찾을 수 없습니다', 'NOT_FOUND', 404);
  if (cat.isDefault) throw appError('기본 카테고리는 수정할 수 없습니다', 'FORBIDDEN', 403);
  if (cat.groupId !== groupId) throw appError('해당 그룹의 카테고리가 아닙니다', 'FORBIDDEN', 403);

  return prisma.category.update({ where: { id: categoryId }, data });
}

export async function deleteCategory(groupId: string, categoryId: string) {
  const cat = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!cat) throw appError('카테고리를 찾을 수 없습니다', 'NOT_FOUND', 404);
  if (cat.isDefault) throw appError('기본 카테고리는 삭제할 수 없습니다', 'FORBIDDEN', 403);
  if (cat.groupId !== groupId) throw appError('해당 그룹의 카테고리가 아닙니다', 'FORBIDDEN', 403);

  const txCount = await prisma.transaction.count({ where: { categoryId } });
  if (txCount > 0) {
    throw appError('해당 카테고리를 사용하는 거래가 있어 삭제할 수 없습니다', 'CONFLICT', 409);
  }

  await prisma.category.delete({ where: { id: categoryId } });
}
