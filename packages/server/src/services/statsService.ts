import prisma from '../prisma/client.js';
import { TransactionType } from '@prisma/client';

// Legacy types/functions kept for toolExecutor.ts compatibility
export interface MonthlyStats {
  year: number;
  month: number;
  totalIncome: number;
  totalExpense: number;
  net: number;
  categories: {
    id: string;
    name: string;
    amount: number;
    count: number;
    ratio: number;
  }[];
  prevMonth: {
    year: number;
    month: number;
    totalIncome: number;
    totalExpense: number;
  };
  expenseChange: number | null;
}

export async function getMonthlyStats(
  groupId: string,
  year: number,
  month: number,
  userId?: string
): Promise<MonthlyStats> {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  const userFilter = userId ? { userId } : {};

  const transactions = await prisma.transaction.findMany({
    where: { groupId, ...userFilter, date: { gte: startDate, lte: endDate } },
    include: { category: { select: { id: true, name: true } } },
  });

  let totalIncome = 0;
  let totalExpense = 0;
  const catMap: Record<string, { name: string; amount: number; count: number }> = {};

  for (const tx of transactions) {
    if (tx.type === 'INCOME') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      if (!catMap[tx.categoryId]) {
        catMap[tx.categoryId] = { name: tx.category.name, amount: 0, count: 0 };
      }
      catMap[tx.categoryId].amount += tx.amount;
      catMap[tx.categoryId].count += 1;
    }
  }

  const categories = Object.entries(catMap)
    .map(([id, data]) => ({
      id,
      name: data.name,
      amount: data.amount,
      count: data.count,
      ratio: totalExpense > 0 ? Math.round((data.amount / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevStart = new Date(prevYear, prevMonth - 1, 1);
  const prevEnd = new Date(prevYear, prevMonth, 0);

  const prevTxs = await prisma.transaction.findMany({
    where: { groupId, ...userFilter, date: { gte: prevStart, lte: prevEnd } },
  });

  let prevIncome = 0;
  let prevExpense = 0;
  for (const tx of prevTxs) {
    if (tx.type === 'INCOME') prevIncome += tx.amount;
    else prevExpense += tx.amount;
  }

  return {
    year,
    month,
    totalIncome,
    totalExpense,
    net: totalIncome - totalExpense,
    categories,
    prevMonth: { year: prevYear, month: prevMonth, totalIncome: prevIncome, totalExpense: prevExpense },
    expenseChange:
      prevExpense > 0 ? Math.round(((totalExpense - prevExpense) / prevExpense) * 100) : null,
  };
}

export async function getMonthlySummary(groupId: string, year: number, month: number, userId?: string) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  const userFilter = userId ? { userId } : {};

  const [incomeAgg, expenseAgg, count] = await Promise.all([
    prisma.transaction.aggregate({
      where: { groupId, ...userFilter, type: 'INCOME', date: { gte: startDate, lte: endDate } },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { groupId, ...userFilter, type: 'EXPENSE', date: { gte: startDate, lte: endDate } },
      _sum: { amount: true },
    }),
    prisma.transaction.count({
      where: { groupId, ...userFilter, date: { gte: startDate, lte: endDate } },
    }),
  ]);

  const income = incomeAgg._sum.amount ?? 0;
  const expense = expenseAgg._sum.amount ?? 0;

  return { year, month, income, expense, balance: income - expense, transactionCount: count };
}

export async function getCategoryStats(
  groupId: string,
  year: number,
  month: number,
  type: TransactionType = 'EXPENSE',
  userId?: string
) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);
  const userFilter = userId ? { userId } : {};

  const grouped = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: { groupId, ...userFilter, type, date: { gte: startDate, lte: endDate } },
    _sum: { amount: true },
    _count: { id: true },
    orderBy: { _sum: { amount: 'desc' } },
  });

  if (grouped.length === 0) return { items: [], total: 0 };

  const categoryIds = grouped.map((g) => g.categoryId);
  const categories = await prisma.category.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true, icon: true },
  });
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  const total = grouped.reduce((s, g) => s + (g._sum.amount ?? 0), 0);

  const rawItems = grouped.map((g) => ({
    category: catMap[g.categoryId] ?? { id: g.categoryId, name: '(삭제됨)', icon: null },
    amount: g._sum.amount ?? 0,
    percentage: total > 0 ? Math.round(((g._sum.amount ?? 0) / total) * 1000) / 10 : 0,
    count: g._count.id,
  }));

  // Adjust last item to make percentages sum exactly to 100
  if (total > 0 && rawItems.length > 0) {
    const sumExceptLast = rawItems.slice(0, -1).reduce((s, i) => s + i.percentage, 0);
    rawItems[rawItems.length - 1].percentage =
      Math.round((100 - sumExceptLast) * 10) / 10;
  }

  return { items: rawItems, total };
}

export async function getTrend(groupId: string, months: number, userId?: string) {
  const now = new Date();
  const data: { year: number; month: number; income: number; expense: number }[] = [];
  const userFilter = userId ? { userId } : {};

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const startDate = new Date(y, m - 1, 1);
    const endDate = new Date(y, m, 0);

    const [incAgg, expAgg] = await Promise.all([
      prisma.transaction.aggregate({
        where: { groupId, ...userFilter, type: 'INCOME', date: { gte: startDate, lte: endDate } },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { groupId, ...userFilter, type: 'EXPENSE', date: { gte: startDate, lte: endDate } },
        _sum: { amount: true },
      }),
    ]);

    data.push({
      year: y,
      month: m,
      income: incAgg._sum.amount ?? 0,
      expense: expAgg._sum.amount ?? 0,
    });
  }

  return { data };
}

export async function getCompareStats(groupId: string, year: number, month: number) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);

  const members = await prisma.groupMember.findMany({
    where: { groupId },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { joinedAt: 'asc' },
  });

  // Gather all transactions for the group this month
  const allTransactions = await prisma.transaction.findMany({
    where: { groupId, type: 'EXPENSE', date: { gte: startDate, lte: endDate } },
    include: { category: { select: { id: true, name: true } } },
  });

  const memberResults = members.map((m) => {
    const userTxs = allTransactions.filter((tx) => tx.userId === m.userId);
    const totalExpense = userTxs.reduce((s, tx) => s + tx.amount, 0);

    const catMap: Record<string, { name: string; amount: number }> = {};
    for (const tx of userTxs) {
      if (!catMap[tx.categoryId]) {
        catMap[tx.categoryId] = { name: tx.category.name, amount: 0 };
      }
      catMap[tx.categoryId].amount += tx.amount;
    }

    const byCategory = Object.entries(catMap)
      .map(([, data]) => ({
        category: data.name,
        amount: data.amount,
        percentage: totalExpense > 0 ? Math.round((data.amount / totalExpense) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      user: m.user,
      totalExpense: m.totalVisible ? totalExpense : null,
      totalVisible: m.totalVisible,
      byCategory,
      _rawTotal: totalExpense,
    };
  });

  // Group average
  const memberCount = memberResults.length;
  const avgTotal = memberCount > 0
    ? Math.round(memberResults.reduce((s, m) => s + m._rawTotal, 0) / memberCount)
    : 0;

  // Average per category
  const catSums: Record<string, { name: string; total: number; count: number }> = {};
  for (const m of memberResults) {
    for (const bc of m.byCategory) {
      if (!catSums[bc.category]) {
        catSums[bc.category] = { name: bc.category, total: 0, count: 0 };
      }
      catSums[bc.category].total += bc.amount;
      catSums[bc.category].count += 1;
    }
  }

  const avgByCat = Object.entries(catSums)
    .map(([, data]) => ({
      category: data.name,
      amount: Math.round(data.total / memberCount),
      percentage: avgTotal > 0
        ? Math.round((data.total / memberCount / avgTotal) * 1000) / 10
        : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    month: `${year}-${String(month).padStart(2, '0')}`,
    members: memberResults.map(({ _rawTotal: _, ...rest }) => rest),
    groupAverage: { totalExpense: avgTotal, byCategory: avgByCat },
  };
}

export async function getMemberStats(groupId: string, year: number, month: number) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0);

  const grouped = await prisma.transaction.groupBy({
    by: ['userId'],
    where: { groupId, type: 'EXPENSE', date: { gte: startDate, lte: endDate } },
    _sum: { amount: true },
    _count: { id: true },
  });

  if (grouped.length === 0) return { items: [] };

  const userIds = grouped.map((g) => g.userId);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true },
  });
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  const items = grouped
    .map((g) => ({
      user: userMap[g.userId] ?? { id: g.userId, name: '(알 수 없음)' },
      amount: g._sum.amount ?? 0,
      count: g._count.id,
    }))
    .sort((a, b) => b.amount - a.amount);

  return { items };
}
