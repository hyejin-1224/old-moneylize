import prisma from '../prisma/client.js';
import { TransactionType, Prisma } from '@prisma/client';

type AppError = Error & { code: string; status: number };

function appError(msg: string, code: string, status: number): AppError {
  const err = new Error(msg) as AppError;
  err.code = code;
  err.status = status;
  return err;
}

const transactionInclude = {
  category: { select: { id: true, name: true, icon: true } },
  user: { select: { id: true, name: true } },
} satisfies Prisma.TransactionInclude;

export async function createTransaction(
  userId: string,
  groupId: string,
  data: {
    type: TransactionType;
    amount: number;
    categoryId: string;
    date: string;
    memo?: string;
  }
) {
  if (!Number.isInteger(data.amount) || data.amount <= 0) {
    throw appError('금액은 양수 정수여야 합니다', 'BAD_REQUEST', 400);
  }

  const category = await prisma.category.findFirst({
    where: { id: data.categoryId, OR: [{ isDefault: true }, { groupId }] },
  });
  if (!category) throw appError('카테고리를 찾을 수 없습니다', 'NOT_FOUND', 404);

  return prisma.transaction.create({
    data: {
      type: data.type,
      amount: data.amount,
      categoryId: data.categoryId,
      groupId,
      userId,
      date: new Date(data.date),
      memo: data.memo,
    },
    include: transactionInclude,
  });
}

interface ListOptions {
  startDate?: string;
  endDate?: string;
  type?: TransactionType;
  categoryId?: string;
  userId?: string;
  page: number;
  limit: number;
}

export async function listTransactions(groupId: string, opts: ListOptions) {
  const { startDate, endDate, type, categoryId, userId, page, limit } = opts;

  const where: Prisma.TransactionWhereInput = {
    groupId,
    ...(type && { type }),
    ...(categoryId && { categoryId }),
    ...(userId && { userId }),
    ...((startDate || endDate) && {
      date: {
        ...(startDate && { gte: new Date(startDate) }),
        ...(endDate && { lte: new Date(endDate) }),
      },
    }),
  };

  const [total, data] = await prisma.$transaction([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: transactionInclude,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getTransaction(groupId: string, transactionId: string) {
  const tx = await prisma.transaction.findUnique({
    where: { id: transactionId },
    include: transactionInclude,
  });
  if (!tx) throw appError('거래를 찾을 수 없습니다', 'NOT_FOUND', 404);
  if (tx.groupId !== groupId) throw appError('해당 그룹의 거래가 아닙니다', 'FORBIDDEN', 403);
  return tx;
}

export async function updateTransaction(
  groupId: string,
  transactionId: string,
  data: {
    type?: TransactionType;
    amount?: number;
    categoryId?: string;
    date?: string;
    memo?: string;
  },
  actorUserId?: string
) {
  const tx = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!tx) throw appError('거래를 찾을 수 없습니다', 'NOT_FOUND', 404);
  if (tx.groupId !== groupId) throw appError('해당 그룹의 거래가 아닙니다', 'FORBIDDEN', 403);
  if (actorUserId && tx.userId !== actorUserId) {
    throw appError('비교형 그룹에서는 본인 거래만 수정할 수 있습니다', 'FORBIDDEN', 403);
  }

  if (data.amount !== undefined && (!Number.isInteger(data.amount) || data.amount <= 0)) {
    throw appError('금액은 양수 정수여야 합니다', 'BAD_REQUEST', 400);
  }

  if (data.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, OR: [{ isDefault: true }, { groupId }] },
    });
    if (!category) throw appError('카테고리를 찾을 수 없습니다', 'NOT_FOUND', 404);
  }

  return prisma.transaction.update({
    where: { id: transactionId },
    data: {
      ...(data.type && { type: data.type }),
      ...(data.amount !== undefined && { amount: data.amount }),
      ...(data.categoryId && { categoryId: data.categoryId }),
      ...(data.date && { date: new Date(data.date) }),
      ...(data.memo !== undefined && { memo: data.memo }),
    },
    include: transactionInclude,
  });
}

export async function deleteTransaction(
  groupId: string,
  transactionId: string,
  actorUserId?: string
) {
  const tx = await prisma.transaction.findUnique({ where: { id: transactionId } });
  if (!tx) throw appError('거래를 찾을 수 없습니다', 'NOT_FOUND', 404);
  if (tx.groupId !== groupId) throw appError('해당 그룹의 거래가 아닙니다', 'FORBIDDEN', 403);
  if (actorUserId && tx.userId !== actorUserId) {
    throw appError('비교형 그룹에서는 본인 거래만 삭제할 수 있습니다', 'FORBIDDEN', 403);
  }
  await prisma.transaction.delete({ where: { id: transactionId } });
}
