import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { listTransactions, deleteTransaction, Transaction, Pagination } from '../api/transactionApi.js';
import { listCategories, Category } from '../api/categoryApi.js';
import { getBudgetStatus, BudgetStatus } from '../api/budgetApi.js';
import { getGroup, getCompareStats, CompareStats } from '../api/groupApi.js';
import { useGroupRole } from '../hooks/useGroupRole.js';
import { useAuth } from '../hooks/useAuth.js';
import Layout from '../components/Layout.js';

const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAY_NAMES[d.getDay()]})`;
}

function formatAmount(amount: number) {
  return amount.toLocaleString('ko-KR') + '원';
}

function groupByDate(transactions: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const key = tx.date.slice(0, 10);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(tx);
  }
  return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
}

type FilterType = 'ALL' | 'INCOME' | 'EXPENSE';

export default function DashboardPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const myRole = useGroupRole(groupId);

  const [groupType, setGroupType] = useState<'SHARED' | 'COMPARE'>('SHARED');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgetStatus, setBudgetStatus] = useState<BudgetStatus | null>(null);
  const [compareStats, setCompareStats] = useState<CompareStats | null>(null);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [filterType, setFilterType] = useState<FilterType>('ALL');
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [deleteError, setDeleteError] = useState('');

  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = new Date(year, month, 0).toISOString().slice(0, 10);

  const load = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const { group } = await getGroup(groupId);
      const type = group.type;
      setGroupType(type);

      const promises: Promise<unknown>[] = [
        listTransactions(groupId, {
          startDate,
          endDate,
          type: filterType !== 'ALL' ? filterType : undefined,
          categoryId: filterCategoryId || undefined,
          page,
          limit: 50,
        }),
        getBudgetStatus(groupId, year, month),
      ];

      if (type === 'COMPARE') {
        promises.push(getCompareStats(groupId, year, month));
      }

      const results = await Promise.all(promises);
      const txResult = results[0] as Awaited<ReturnType<typeof listTransactions>>;
      const budgetResult = results[1] as Awaited<ReturnType<typeof getBudgetStatus>>;

      setTransactions(txResult.data);
      setPagination(txResult.pagination);
      setBudgetStatus(budgetResult);

      if (type === 'COMPARE' && results[2]) {
        setCompareStats(results[2] as CompareStats);
      } else {
        setCompareStats(null);
      }
    } finally {
      setLoading(false);
    }
  }, [groupId, startDate, endDate, filterType, filterCategoryId, page, year, month]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!groupId) return;
    listCategories(groupId).then(({ categories: cats }) => setCategories(cats));
  }, [groupId]);

  async function handleDelete(txId: string) {
    if (!groupId || !confirm('거래를 삭제하시겠습니까?')) return;
    setDeleteError('');
    try {
      await deleteTransaction(groupId, txId);
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setDeleteError(e.response?.data?.error?.message ?? '삭제에 실패했습니다');
    }
  }

  function prevMonth() {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
    setPage(1);
  }

  function nextMonth() {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
    setPage(1);
  }

  const grouped = groupByDate(transactions);
  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((s, t) => s + t.amount, 0);

  // Build compare chart data per category
  function buildCompareChartData() {
    if (!compareStats || !user) return [];
    const categories = new Set<string>();
    for (const m of compareStats.members) {
      for (const bc of m.byCategory) categories.add(bc.category);
    }
    return Array.from(categories).map((cat) => {
      const row: Record<string, number | string> = { category: cat };
      for (const m of compareStats.members) {
        const entry = m.byCategory.find((bc) => bc.category === cat);
        row[m.user.name] = entry?.amount ?? 0;
      }
      row['그룹평균'] = compareStats.groupAverage.byCategory.find((bc) => bc.category === cat)?.amount ?? 0;
      return row;
    });
  }

  function getMyCompareInsight() {
    if (!compareStats || !user) return null;
    const me = compareStats.members.find((m) => m.user.id === user.id);
    if (!me) return null;
    const avg = compareStats.groupAverage.totalExpense;
    if (!me.totalVisible || avg === 0 || me.totalExpense === null) return null;
    const diff = me.totalExpense - avg;
    const pct = Math.round((diff / avg) * 100);
    return { diff, pct };
  }

  const MEMBER_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#3b82f6', '#8b5cf6'];

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
            <div className="bg-blue-100 p-3 rounded-2xl flex-shrink-0">
              <Wallet className="text-blue-600 w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">이번 달 잔액</p>
              <h3 className="text-lg font-bold text-slate-800">
                {formatAmount(totalIncome - totalExpense)}
              </h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
            <div className="bg-green-100 p-3 rounded-2xl flex-shrink-0">
              <ArrowUpRight className="text-green-600 w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">수입</p>
              <h3 className="text-lg font-bold text-green-600">+{formatAmount(totalIncome)}</h3>
            </div>
          </div>
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
            <div className="bg-rose-100 p-3 rounded-2xl flex-shrink-0">
              <ArrowDownRight className="text-rose-600 w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">지출</p>
              <h3 className="text-lg font-bold text-rose-600">-{formatAmount(totalExpense)}</h3>
            </div>
          </div>
        </div>

        {deleteError && (
          <p className="text-sm text-rose-500 bg-rose-50 border border-rose-100 rounded-2xl px-4 py-3">
            {deleteError}
          </p>
        )}

        {/* COMPARE: Group comparison chart */}
        {groupType === 'COMPARE' && compareStats && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-base">멤버별 카테고리 지출 비교</h3>
              {(() => {
                const insight = getMyCompareInsight();
                if (!insight) return null;
                const { pct } = insight;
                const isOver = pct > 0;
                const Icon = pct === 0 ? Minus : isOver ? TrendingUp : TrendingDown;
                return (
                  <span className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                    isOver ? 'bg-rose-100 text-rose-700' : pct < 0 ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    <Icon className="w-3 h-3" />
                    평균 대비 {pct > 0 ? '+' : ''}{pct}%
                  </span>
                );
              })()}
            </div>

            {/* Total expense row */}
            <div className="flex flex-wrap gap-2">
              {compareStats.members.map((m) => (
                <div key={m.user.id} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm ${
                  m.user.id === user?.id ? 'bg-indigo-50 border border-indigo-200' : 'bg-slate-50 border border-slate-200'
                }`}>
                  <div className="w-2 h-2 rounded-full" style={{
                    backgroundColor: MEMBER_COLORS[compareStats.members.indexOf(m) % MEMBER_COLORS.length]
                  }} />
                  <span className="font-medium text-slate-700">{m.user.name}</span>
                  {m.user.id === user?.id && <span className="text-xs text-indigo-500">(나)</span>}
                  <span className="text-slate-500 font-semibold">
                    {m.totalExpense !== null
                      ? m.totalExpense.toLocaleString('ko-KR') + '원'
                      : '비공개'}
                  </span>
                </div>
              ))}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm bg-amber-50 border border-amber-200">
                <div className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="font-medium text-amber-700">그룹 평균</span>
                <span className="text-amber-600 font-semibold">
                  {compareStats.groupAverage.totalExpense.toLocaleString('ko-KR')}원
                </span>
              </div>
            </div>

            {/* Bar chart */}
            {buildCompareChartData().length > 0 && (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={buildCompareChartData()} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => v >= 10000 ? `${Math.round(v / 10000)}만` : String(v)} />
                  <Tooltip formatter={(value) => typeof value === 'number' ? value.toLocaleString('ko-KR') + '원' : value} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {compareStats.members.map((m, i) => (
                    <Bar
                      key={m.user.id}
                      dataKey={m.user.name}
                      fill={MEMBER_COLORS[i % MEMBER_COLORS.length]}
                      radius={[4, 4, 0, 0]}
                      opacity={m.user.id === user?.id ? 1 : 0.7}
                    />
                  ))}
                  <ReferenceLine
                    y={compareStats.groupAverage.byCategory.length > 0
                      ? compareStats.groupAverage.byCategory.reduce((s, c) => s + c.amount, 0) / compareStats.groupAverage.byCategory.length
                      : 0}
                    stroke="#f59e0b"
                    strokeDasharray="4 2"
                    strokeWidth={2}
                    label={{ value: '그룹 평균', position: 'right', fontSize: 10, fill: '#f59e0b' }}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}

        {/* Budget status section */}
        {budgetStatus &&
          (budgetStatus.total.budget > 0 || budgetStatus.categories.length > 0) && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 space-y-4">
            <h3 className="font-bold text-slate-800 text-base">예산 현황</h3>

            {/* Total budget progress */}
            {budgetStatus.total.budget > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">전체 예산</span>
                  <span className="text-slate-500">
                    {budgetStatus.total.spent.toLocaleString('ko-KR')}원{' '}
                    <span className="text-slate-400">/ {budgetStatus.total.budget.toLocaleString('ko-KR')}원</span>
                    <span
                      className={`ml-2 font-semibold ${
                        budgetStatus.total.percentage >= 100
                          ? 'text-rose-600'
                          : budgetStatus.total.percentage >= 80
                          ? 'text-amber-600'
                          : 'text-indigo-600'
                      }`}
                    >
                      {budgetStatus.total.percentage}%
                    </span>
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full transition-all ${
                      budgetStatus.total.percentage >= 100
                        ? 'bg-rose-500'
                        : budgetStatus.total.percentage >= 80
                        ? 'bg-amber-400'
                        : 'bg-indigo-500'
                    }`}
                    style={{ width: `${Math.min(budgetStatus.total.percentage, 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Category budgets */}
            {budgetStatus.categories.length > 0 && (
              <div className="space-y-3 pt-1">
                {budgetStatus.categories.map((c) => (
                  <div key={c.category?.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className={`flex items-center gap-1 ${c.isOver ? 'font-semibold text-rose-600' : 'text-slate-600'}`}>
                        {c.category?.icon && <span>{c.category.icon}</span>}
                        {c.category?.name}
                        {c.noBudget && (
                          <span className="text-xs bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded-full ml-1">
                            예산 없음
                          </span>
                        )}
                        {!c.noBudget && c.isOver && (
                          <span className="text-xs bg-rose-100 text-rose-600 px-1.5 py-0.5 rounded-full ml-1">
                            초과
                          </span>
                        )}
                        {!c.noBudget && !c.isOver && c.percentage >= 80 && (
                          <span className="text-xs bg-amber-100 text-amber-600 px-1.5 py-0.5 rounded-full ml-1">
                            주의
                          </span>
                        )}
                      </span>
                      <span className="text-slate-400 text-xs">
                        {c.noBudget
                          ? `${c.spent.toLocaleString('ko-KR')}원 지출`
                          : `${c.spent.toLocaleString('ko-KR')} / ${c.budget.toLocaleString('ko-KR')}원`}
                      </span>
                    </div>
                    {!c.noBudget && (
                      <div className="w-full bg-slate-100 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-all ${
                            c.isOver ? 'bg-rose-500' : c.percentage >= 80 ? 'bg-amber-400' : 'bg-indigo-400'
                          }`}
                          style={{ width: `${Math.min(c.percentage, 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Transaction list card */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100">
          {/* Card header: month nav + filters */}
          <div className="p-5 border-b border-slate-100 space-y-4">
            {/* Month navigator */}
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-lg">거래 내역</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={prevMonth}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold text-slate-700 min-w-[80px] text-center">
                  {year}년 {month}월
                </span>
                <button
                  onClick={nextMonth}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2 items-center">
              {(['ALL', 'EXPENSE', 'INCOME'] as FilterType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    setFilterType(t);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    filterType === t
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {t === 'ALL' ? '전체' : t === 'EXPENSE' ? '지출' : '수입'}
                </button>
              ))}
              <select
                value={filterCategoryId}
                onChange={(e) => {
                  setFilterCategoryId(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-1.5 rounded-full border border-slate-200 text-sm text-slate-600 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300 transition-all"
              >
                <option value="">전체 카테고리</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Transaction items */}
          <div className="divide-y divide-slate-50">
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
              </div>
            ) : grouped.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <p className="font-medium">거래 내역이 없습니다</p>
                <p className="text-sm mt-1">+ 버튼으로 거래를 추가해보세요</p>
              </div>
            ) : (
              grouped.map(([dateKey, txs]) => {
                const dayIncome = txs
                  .filter((t) => t.type === 'INCOME')
                  .reduce((s, t) => s + t.amount, 0);
                const dayExpense = txs
                  .filter((t) => t.type === 'EXPENSE')
                  .reduce((s, t) => s + t.amount, 0);

                return (
                  <div key={dateKey}>
                    {/* Date header */}
                    <div className="flex items-center justify-between px-5 py-2.5 bg-slate-50">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                        {formatDate(dateKey)}
                      </span>
                      <div className="flex items-center space-x-3 text-xs font-semibold">
                        {dayIncome > 0 && (
                          <span className="text-green-600">+{formatAmount(dayIncome)}</span>
                        )}
                        {dayExpense > 0 && (
                          <span className="text-rose-500">-{formatAmount(dayExpense)}</span>
                        )}
                      </div>
                    </div>

                    {/* Transactions for this date */}
                    {txs.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center px-5 py-3.5 hover:bg-slate-50 transition-colors group"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${
                            tx.type === 'INCOME'
                              ? 'bg-green-50 text-green-600'
                              : 'bg-rose-50 text-rose-600'
                          }`}
                        >
                          {tx.category.icon ?? '📁'}
                        </div>
                        <div className="ml-3 flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 text-sm">{tx.category.name}</p>
                          <p className="text-xs text-slate-400 truncate">
                            {tx.memo ? tx.memo : tx.user.name}
                            {tx.memo && ` • ${tx.user.name}`}
                          </p>
                        </div>
                        <div className="ml-3 flex items-center space-x-2">
                          <p
                            className={`font-bold text-sm ${
                              tx.type === 'INCOME' ? 'text-green-600' : 'text-slate-800'
                            }`}
                          >
                            {tx.type === 'EXPENSE' ? '-' : '+'}
                            {formatAmount(tx.amount)}
                          </p>
                          {/* Action buttons: COMPARE는 항상 본인만, SHARED는 기존 규칙 */}
                          {(groupType === 'COMPARE' ? tx.user.id === user?.id : (myRole !== 'MEMBER' || tx.user.id === user?.id)) && (
                            <div className="hidden group-hover:flex items-center space-x-1">
                              <button
                                onClick={() =>
                                  navigate(`/dashboard/${groupId}/transactions/${tx.id}/edit`)
                                }
                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(tx.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 p-4 border-t border-slate-100">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                이전
              </button>
              <span className="text-sm text-slate-500 font-medium">
                {page} / {pagination.totalPages}
              </span>
              <button
                disabled={page === pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                다음
              </button>
            </div>
          )}
        </div>
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate(`/dashboard/${groupId}/transactions/new`)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-xl shadow-indigo-200 flex items-center justify-center hover:bg-indigo-700 transition-colors z-40"
      >
        <Plus className="w-7 h-7" />
      </button>
    </Layout>
  );
}
