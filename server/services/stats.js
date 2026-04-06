import { getTransactions } from './storage.js';

function prevMonthStr(month) {
  const [yy, mm] = month.split('/').map(Number);
  if (mm === 1) return `${String(yy - 1).padStart(2, '0')}/12`;
  return `${String(yy).padStart(2, '0')}/${String(mm - 1).padStart(2, '0')}`;
}

function calcChange(current, prev) {
  if (prev === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - prev) / prev) * 1000) / 10;
}

export async function getStats(month) {
  const current = await getTransactions({ month });
  const prevMonth = prevMonthStr(month);
  const prev = await getTransactions({ month: prevMonth });

  const totalIncome = current
    .filter((t) => t.type === '수입')
    .reduce((s, t) => s + t.amount, 0);

  const totalExpense = current
    .filter((t) => t.type === '지출')
    .reduce((s, t) => s + t.amount, 0);

  const prevTotalExpense = prev
    .filter((t) => t.type === '지출')
    .reduce((s, t) => s + t.amount, 0);

  const categoryMap = {};
  current
    .filter((t) => t.type === '지출')
    .forEach((t) => {
      categoryMap[t.category] = (categoryMap[t.category] ?? 0) + t.amount;
    });

  const categoryStats = Object.entries(categoryMap)
    .map(([category, amount]) => ({
      category,
      amount,
      percent: totalExpense > 0
        ? Math.round((amount / totalExpense) * 1000) / 10
        : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const prevCategoryMap = {};
  prev
    .filter((t) => t.type === '지출')
    .forEach((t) => {
      prevCategoryMap[t.category] = (prevCategoryMap[t.category] ?? 0) + t.amount;
    });

  const categoryChanges = {};
  Object.keys({ ...categoryMap, ...prevCategoryMap }).forEach((cat) => {
    categoryChanges[cat] = calcChange(
      categoryMap[cat] ?? 0,
      prevCategoryMap[cat] ?? 0,
    );
  });

  return {
    month,
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    categoryStats,
    prevMonth: {
      month: prevMonth,
      totalExpense: prevTotalExpense,
      expenseChange: calcChange(totalExpense, prevTotalExpense),
      categoryChanges,
    },
  };
}

export async function generateReport(month, stats) {
  const topCategories = stats.categoryStats.slice(0, 3);
  const biggestCategory = topCategories[0] ?? null;

  return {
    month,
    summary: {
      totalIncome: stats.totalIncome,
      totalExpense: stats.totalExpense,
      balance: stats.balance,
      expenseChange: stats.prevMonth.expenseChange,
    },
    topCategories,
    biggestCategory,
    categoryChanges: stats.prevMonth.categoryChanges,
  };
}
