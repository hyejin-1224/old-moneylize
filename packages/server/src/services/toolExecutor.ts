import { TransactionType } from '@prisma/client';
import * as transactionService from './transactionService.js';
import * as categoryService from './categoryService.js';
import * as statsService from './statsService.js';
import * as budgetService from './budgetService.js';

async function resolveCategoryId(
  groupId: string,
  categoryName: string,
  type: TransactionType
): Promise<string> {
  const categories = await categoryService.listCategories(groupId, type);
  let cat = categories.find((c) => c.name === categoryName);
  if (!cat) {
    cat = categories.find((c) => c.name.toLowerCase() === categoryName.toLowerCase());
  }
  if (!cat) {
    cat = categories.find(
      (c) =>
        c.name.toLowerCase().includes(categoryName.toLowerCase()) ||
        categoryName.toLowerCase().includes(c.name.toLowerCase())
    );
  }
  if (!cat) {
    const available = categories.map((c) => c.name).join(', ');
    throw new Error(
      `카테고리를 찾을 수 없습니다: "${categoryName}". 사용 가능한 카테고리: ${available}`
    );
  }
  return cat.id;
}

function determinePersona(stats: statsService.MonthlyStats) {
  const { categories, totalExpense, expenseChange } = stats;

  if (totalExpense === 0) {
    return { name: '⚖️ 균형잡힌 소비자', description: '이번 달 지출 내역이 없습니다.' };
  }

  const foodCat = categories.find((c) =>
    ['식비', '외식', '음식', '카페', '배달'].some((k) => c.name.includes(k))
  );
  if (foodCat && foodCat.ratio >= 40) {
    return {
      name: '🍽️ 식도락가',
      description: `식비가 전체 지출의 ${foodCat.ratio}%를 차지하고 있어요.`,
    };
  }

  if (expenseChange !== null && expenseChange <= -20) {
    return {
      name: '💰 절약왕',
      description: `전월 대비 지출이 ${Math.abs(expenseChange)}% 감소했어요!`,
    };
  }

  const transportCat = categories.find((c) =>
    ['교통', '대중교통', '주유', '택시'].some((k) => c.name.includes(k))
  );
  if (transportCat && transportCat.ratio >= 25) {
    return {
      name: '🚌 교통비 마스터',
      description: `교통비가 전체 지출의 ${transportCat.ratio}%를 차지하고 있어요.`,
    };
  }

  const selfDevCat = categories.find((c) =>
    ['자기계발', '교육', '도서', '책'].some((k) => c.name.includes(k))
  );
  if (selfDevCat && selfDevCat.ratio >= 15) {
    return {
      name: '📚 자기투자형',
      description: `자기계발에 전체 지출의 ${selfDevCat.ratio}%를 투자하고 있어요.`,
    };
  }

  const maxRatio = categories.length > 0 ? Math.max(...categories.map((c) => c.ratio)) : 0;
  if (maxRatio < 30) {
    return {
      name: '⚖️ 균형잡힌 소비자',
      description: '특정 카테고리에 편중되지 않고 고르게 소비하고 있어요.',
    };
  }

  return { name: '📊 일반 소비자', description: '평균적인 소비 패턴을 보이고 있어요.' };
}

export async function executeToolCall(
  toolName: string,
  toolInput: Record<string, unknown>,
  context: { userId: string; groupId: string; groupType?: 'SHARED' | 'COMPARE' }
): Promise<unknown> {
  const { userId, groupId } = context;
  const isCompare = context.groupType === 'COMPARE';

  switch (toolName) {
    case 'addTransaction': {
      const { date, type, categoryName, amount, memo } = toolInput as {
        date: string;
        type: TransactionType;
        categoryName: string;
        amount: number;
        memo?: string;
      };
      const categoryId = await resolveCategoryId(groupId, categoryName, type);
      const tx = await transactionService.createTransaction(userId, groupId, {
        type,
        amount,
        categoryId,
        date,
        memo,
      });
      return { success: true, transaction: tx };
    }

    case 'getTransactions': {
      const { startDate, endDate, type, categoryName, keyword } = toolInput as {
        startDate?: string;
        endDate?: string;
        type?: TransactionType;
        categoryName?: string;
        keyword?: string;
      };

      let categoryId: string | undefined;
      if (categoryName) {
        const cats = await categoryService.listCategories(groupId);
        const cat = cats.find(
          (c) =>
            c.name.toLowerCase() === categoryName.toLowerCase() ||
            c.name.toLowerCase().includes(categoryName.toLowerCase())
        );
        categoryId = cat?.id;
      }

      const result = await transactionService.listTransactions(groupId, {
        startDate,
        endDate,
        type,
        categoryId,
        userId: isCompare ? userId : undefined,
        page: 1,
        limit: 50,
      });

      let transactions = result.data;
      if (keyword) {
        transactions = transactions.filter(
          (tx) => tx.memo && tx.memo.toLowerCase().includes(keyword.toLowerCase())
        );
      }

      return { transactions, total: transactions.length };
    }

    case 'updateTransaction': {
      const { id, date, type, categoryName, amount, memo } = toolInput as {
        id: string;
        date?: string;
        type?: TransactionType;
        categoryName?: string;
        amount?: number;
        memo?: string;
      };

      let categoryId: string | undefined;
      if (categoryName) {
        const tx = await transactionService.getTransaction(groupId, id);
        const targetType = type ?? tx.type;
        categoryId = await resolveCategoryId(groupId, categoryName, targetType);
      }

      const updated = await transactionService.updateTransaction(
        groupId,
        id,
        { date, type, categoryId, amount, memo },
        isCompare ? userId : undefined
      );
      return { success: true, transaction: updated };
    }

    case 'deleteTransaction': {
      const { id } = toolInput as { id: string };
      await transactionService.deleteTransaction(groupId, id, isCompare ? userId : undefined);
      return { success: true };
    }

    case 'getStats': {
      const { year, month } = toolInput as { year: number; month: number };
      return statsService.getMonthlyStats(groupId, year, month, isCompare ? userId : undefined);
    }

    case 'getCompareStats': {
      const { year, month } = toolInput as { year: number; month: number };
      return statsService.getCompareStats(groupId, year, month);
    }

    case 'generateReport': {
      const { year, month, stats } = toolInput as {
        year: number;
        month: number;
        stats: statsService.MonthlyStats;
      };
      const persona = determinePersona(stats);
      return { year, month, persona, stats };
    }

    case 'createCategory': {
      const { name, type, icon } = toolInput as {
        name: string;
        type: TransactionType;
        icon?: string;
      };
      const cat = await categoryService.createCategory(groupId, { name, type, icon });
      return { success: true, category: cat };
    }

    case 'getCategories': {
      const { type } = toolInput as { type?: TransactionType };
      const cats = await categoryService.listCategories(groupId, type);
      return { categories: cats };
    }

    case 'deleteCategory': {
      const { name, type } = toolInput as { name: string; type?: TransactionType };
      const cats = await categoryService.listCategories(groupId, type);
      const cat = cats.find(
        (c) => c.name === name || c.name.toLowerCase() === name.toLowerCase()
      );
      if (!cat) {
        const available = cats.map((c) => c.name).join(', ');
        return {
          success: false,
          error: `카테고리를 찾을 수 없습니다: "${name}". 사용 가능한 카테고리: ${available}`,
        };
      }
      if (cat.isDefault) {
        return { success: false, error: '기본 카테고리는 삭제할 수 없습니다' };
      }
      try {
        await categoryService.deleteCategory(groupId, cat.id);
        return { success: true, deleted: cat.name };
      } catch (err) {
        const e = err as Error & { code?: string };
        if (e.code === 'CONFLICT') {
          return {
            success: false,
            error: `"${cat.name}" 카테고리를 사용하는 거래가 있어 삭제할 수 없습니다. 해당 거래를 먼저 삭제하거나 카테고리를 변경해주세요.`,
          };
        }
        throw err;
      }
    }

    case 'setBudget': {
      const { year, month, categoryName, amount } = toolInput as {
        year: number;
        month: number;
        categoryName?: string;
        amount: number;
      };
      let categoryId: string | null = null;
      if (categoryName) {
        const cats = await categoryService.listCategories(groupId, 'EXPENSE');
        const cat = cats.find(
          (c) =>
            c.name === categoryName ||
            c.name.toLowerCase() === categoryName.toLowerCase() ||
            c.name.toLowerCase().includes(categoryName.toLowerCase()) ||
            categoryName.toLowerCase().includes(c.name.toLowerCase())
        );
        if (!cat) {
          const available = cats.map((c) => c.name).join(', ');
          return {
            success: false,
            error: `카테고리를 찾을 수 없습니다: "${categoryName}". 사용 가능한 카테고리: ${available}`,
          };
        }
        categoryId = cat.id;
      }
      const budgetUserId = isCompare ? userId : null;
      const result = await budgetService.upsertBudget(groupId, { year, month, categoryId, amount, userId: budgetUserId });
      return { success: true, budget: result.budget, created: result.created };
    }

    case 'getBudgetStatus': {
      const { year, month } = toolInput as { year: number; month: number };
      const budgetUserId = isCompare ? userId : undefined;
      return budgetService.getBudgetStatus(groupId, year, month, budgetUserId);
    }

    default:
      throw new Error(`알 수 없는 도구: ${toolName}`);
  }
}
