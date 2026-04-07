import prisma from '../prisma/client.js';

export async function listBudgets(groupId: string, year: number, month: number, userId?: string) {
  return prisma.budget.findMany({
    where: { groupId, year, month, ...(userId !== undefined ? { userId } : {}) },
    include: { category: { select: { id: true, name: true, icon: true } } },
    orderBy: [{ categoryId: 'asc' }],
  });
}

export async function upsertBudget(
  groupId: string,
  data: { year: number; month: number; categoryId?: string | null; amount: number; userId?: string | null }
) {
  const categoryId = data.categoryId ?? null;
  const userId = data.userId ?? null;
  const existing = await prisma.budget.findFirst({
    where: { groupId, year: data.year, month: data.month, categoryId, userId },
  });
  if (existing) {
    const budget = await prisma.budget.update({
      where: { id: existing.id },
      data: { amount: data.amount },
      include: { category: { select: { id: true, name: true, icon: true } } },
    });
    return { budget, created: false };
  }
  const budget = await prisma.budget.create({
    data: { groupId, year: data.year, month: data.month, categoryId, userId, amount: data.amount },
    include: { category: { select: { id: true, name: true, icon: true } } },
  });
  return { budget, created: true };
}

export async function updateBudget(groupId: string, id: string, amount: number) {
  const budget = await prisma.budget.findUnique({ where: { id } });
  if (!budget || budget.groupId !== groupId) {
    const err = new Error('예산을 찾을 수 없습니다') as Error & { status: number; code: string };
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return prisma.budget.update({
    where: { id },
    data: { amount },
    include: { category: { select: { id: true, name: true, icon: true } } },
  });
}

export async function deleteBudget(groupId: string, id: string) {
  const budget = await prisma.budget.findUnique({ where: { id } });
  if (!budget || budget.groupId !== groupId) {
    const err = new Error('예산을 찾을 수 없습니다') as Error & { status: number; code: string };
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  await prisma.budget.delete({ where: { id } });
}

export async function getBudgetStatus(groupId: string, year: number, month: number, userId?: string) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);

  const [budgets, transactions] = await Promise.all([
    prisma.budget.findMany({
      where: { groupId, year, month, ...(userId !== undefined ? { userId } : {}) },
      include: { category: { select: { id: true, name: true, icon: true } } },
    }),
    prisma.transaction.findMany({
      where: {
        groupId,
        type: 'EXPENSE',
        date: { gte: startDate, lte: endDate },
        ...(userId !== undefined ? { userId } : {}),
      },
      select: { amount: true, categoryId: true },
    }),
  ]);

  // Aggregate spending by category
  const spentByCategory: Record<string, number> = {};
  let totalSpent = 0;
  for (const tx of transactions) {
    spentByCategory[tx.categoryId] = (spentByCategory[tx.categoryId] ?? 0) + tx.amount;
    totalSpent += tx.amount;
  }

  // Total budget (categoryId = null)
  const totalBudget = budgets.find((b) => b.categoryId === null);

  const totalBudgetAmount = totalBudget?.amount ?? 0;
  const totalRemaining = totalBudgetAmount - totalSpent;
  const totalPercentage = totalBudgetAmount > 0 ? Math.round((totalSpent / totalBudgetAmount) * 100 * 10) / 10 : 0;

  // Category budgets (예산이 설정된 카테고리)
  const budgetedCategoryIds = new Set(
    budgets.filter((b) => b.categoryId !== null).map((b) => b.categoryId!)
  );

  const categoryBudgets = budgets
    .filter((b) => b.categoryId !== null)
    .map((b) => {
      const spent = spentByCategory[b.categoryId!] ?? 0;
      const remaining = b.amount - spent;
      const percentage = b.amount > 0 ? Math.round((spent / b.amount) * 100 * 10) / 10 : 0;
      return {
        category: b.category,
        budget: b.amount,
        spent,
        remaining,
        percentage,
        isOver: spent > b.amount,
        noBudget: false,
      };
    });

  // 예산 미설정이지만 지출이 있는 카테고리 추가
  const unbudgetedIds = Object.keys(spentByCategory).filter(
    (id) => !budgetedCategoryIds.has(id)
  );

  const unbudgetedCategories =
    unbudgetedIds.length > 0
      ? await (async () => {
          const cats = await prisma.category.findMany({
            where: { id: { in: unbudgetedIds } },
            select: { id: true, name: true, icon: true },
          });
          return cats.map((cat) => ({
            category: cat,
            budget: 0,
            spent: spentByCategory[cat.id] ?? 0,
            remaining: -(spentByCategory[cat.id] ?? 0),
            percentage: 0,
            isOver: false,
            noBudget: true,
          }));
        })()
      : [];

  return {
    total: {
      budget: totalBudgetAmount,
      spent: totalSpent,
      remaining: totalRemaining,
      percentage: totalPercentage,
    },
    categories: [...categoryBudgets, ...unbudgetedCategories],
  };
}

export async function copyPrevMonthBudgets(groupId: string, year: number, month: number, userId?: string) {
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  const prevBudgets = await prisma.budget.findMany({
    where: { groupId, year: prevYear, month: prevMonth, ...(userId !== undefined ? { userId } : {}) },
  });

  if (prevBudgets.length === 0) return { copied: 0 };

  for (const b of prevBudgets) {
    const existing = await prisma.budget.findFirst({
      where: { groupId, year, month, categoryId: b.categoryId ?? null, userId: b.userId ?? null },
    });
    if (existing) {
      await prisma.budget.update({ where: { id: existing.id }, data: { amount: b.amount } });
    } else {
      await prisma.budget.create({
        data: { groupId, year, month, categoryId: b.categoryId, userId: b.userId, amount: b.amount },
      });
    }
  }
  return { copied: prevBudgets.length };
}
