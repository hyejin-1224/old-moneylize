import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Trash2, Copy } from 'lucide-react';
import Layout from '../components/Layout.js';
import { useGroupRole } from '../hooks/useGroupRole.js';
import { listBudgets, upsertBudget, deleteBudget, getBudgetStatus, copyPrevMonth } from '../api/budgetApi.js';
import { listCategories } from '../api/categoryApi.js';
import type { Budget, BudgetStatus } from '../api/budgetApi.js';
import type { Category } from '../api/categoryApi.js';

function formatAmount(n: number) {
  return n.toLocaleString('ko-KR') + '원';
}

function ProgressBar({ percentage, isOver }: { percentage: number; isOver?: boolean }) {
  const pct = Math.min(percentage, 100);
  const color =
    isOver || percentage >= 100
      ? 'bg-rose-500'
      : percentage >= 80
      ? 'bg-amber-400'
      : 'bg-indigo-500';
  return (
    <div className="w-full bg-slate-100 rounded-full h-2.5">
      <div className={`h-2.5 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function BudgetPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const myRole = useGroupRole(groupId);
  const canManage = myRole === 'OWNER' || myRole === 'ADMIN';
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [status, setStatus] = useState<BudgetStatus | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state for adding new budget
  const [newCategoryId, setNewCategoryId] = useState<string>('');
  const [newAmount, setNewAmount] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [flashType, setFlashType] = useState<'success' | 'error'>('success');

  const load = useCallback(async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const [b, s] = await Promise.all([
        listBudgets(groupId, year, month),
        getBudgetStatus(groupId, year, month),
      ]);
      setBudgets(b);
      setStatus(s);
    } finally {
      setLoading(false);
    }
  }, [groupId, year, month]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!groupId) return;
    listCategories(groupId, 'EXPENSE').then(({ categories: cats }) => setCategories(cats));
  }, [groupId]);

  function prevMonth() {
    if (month === 1) { setYear((y) => y - 1); setMonth(12); }
    else setMonth((m) => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setYear((y) => y + 1); setMonth(1); }
    else setMonth((m) => m + 1);
  }

  async function handleAdd() {
    if (!groupId || !newAmount) return;
    const amount = parseInt(newAmount.replace(/,/g, ''), 10);
    if (isNaN(amount) || amount <= 0) return;
    setSaving(true);
    try {
      await upsertBudget(groupId, {
        year,
        month,
        categoryId: newCategoryId || null,
        amount,
      });
      setNewCategoryId('');
      setNewAmount('');
      await load();
      flash('저장되었습니다');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!groupId || !confirm('예산을 삭제하시겠습니까?')) return;
    try {
      await deleteBudget(groupId, id);
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      flash(e.response?.data?.error?.message ?? '삭제에 실패했습니다', 'error');
    }
  }

  async function handleCopyPrev() {
    if (!groupId) return;
    setCopying(true);
    try {
      const result = await copyPrevMonth(groupId, year, month);
      await load();
      flash(`이전 달 예산 ${result.copied}개가 복사되었습니다`);
    } finally {
      setCopying(false);
    }
  }

  function flash(msg: string, type: 'success' | 'error' = 'success') {
    setFlashType(type);
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  }

  const totalBudget = budgets.find((b) => b.categoryId === null);
  const categoryBudgets = budgets.filter((b) => b.categoryId !== null);

  // Already-budgeted category ids
  const budgetedCatIds = new Set(categoryBudgets.map((b) => b.categoryId));
  const availableCategories = categories.filter((c) => !budgetedCatIds.has(c.id));

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">예산 설정</h2>
          <div className="flex items-center space-x-2">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-slate-700 min-w-[80px] text-center">
              {year}년 {month}월
            </span>
            <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {successMsg && (
          <div className={`text-sm rounded-2xl px-4 py-3 ${
            flashType === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-700'
              : 'bg-green-50 border border-green-200 text-green-700'
          }`}>
            {successMsg}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Budget status overview */}
            {status && status.total.budget > 0 && (
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
                <h3 className="font-bold text-slate-800">이번 달 예산 현황</h3>

                {/* Total */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-700">전체 예산</span>
                    <span className="text-slate-500">
                      {formatAmount(status.total.spent)} / {formatAmount(status.total.budget)}
                      <span className={`ml-1 font-semibold ${
                        status.total.percentage >= 100 ? 'text-rose-600' : status.total.percentage >= 80 ? 'text-amber-600' : 'text-indigo-600'
                      }`}>
                        {status.total.percentage}%
                      </span>
                    </span>
                  </div>
                  <ProgressBar percentage={status.total.percentage} />
                </div>

                {/* Categories */}
                {status.categories.map((c) => (
                  <div key={c.category?.id} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">{c.category?.icon} {c.category?.name}</span>
                      <span className="text-slate-500">
                        {formatAmount(c.spent)} / {formatAmount(c.budget)}
                        <span className={`ml-1 font-semibold ${c.isOver ? 'text-rose-600' : c.percentage >= 80 ? 'text-amber-600' : 'text-indigo-600'}`}>
                          {c.percentage}%
                        </span>
                        {c.isOver && <span className="ml-1 text-rose-500 text-xs">⚠ 초과</span>}
                        {!c.isOver && c.percentage >= 80 && <span className="ml-1 text-amber-500 text-xs">⚠ 주의</span>}
                      </span>
                    </div>
                    <ProgressBar percentage={c.percentage} isOver={c.isOver} />
                  </div>
                ))}
              </div>
            )}

            {/* Existing budgets list */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-800">설정된 예산</h3>
                {canManage && (
                  <button
                    onClick={handleCopyPrev}
                    disabled={copying}
                    className="flex items-center space-x-1.5 text-sm text-indigo-600 hover:text-indigo-700 font-medium disabled:opacity-50"
                  >
                    <Copy className="w-4 h-4" />
                    <span>{copying ? '복사 중...' : '이전 달 복사'}</span>
                  </button>
                )}
              </div>

              {budgets.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm">
                  설정된 예산이 없습니다
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {totalBudget && (
                    <div className="flex items-center justify-between px-5 py-3.5">
                      <span className="font-semibold text-slate-800">전체 예산</span>
                      <div className="flex items-center space-x-3">
                        <span className="font-bold text-indigo-600">{formatAmount(totalBudget.amount)}</span>
                        {canManage && (
                          <button onClick={() => handleDelete(totalBudget.id)} className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {categoryBudgets.map((b) => (
                    <div key={b.id} className="flex items-center justify-between px-5 py-3.5">
                      <span className="text-slate-700">{b.category?.icon} {b.category?.name}</span>
                      <div className="flex items-center space-x-3">
                        <span className="font-bold text-indigo-600">{formatAmount(b.amount)}</span>
                        {canManage && (
                          <button onClick={() => handleDelete(b.id)} className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add budget form (OWNER/ADMIN only) */}
            {canManage && <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
              <h3 className="font-bold text-slate-800">예산 추가</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">카테고리</label>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="">전체 예산 (카테고리 없음)</option>
                    {availableCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-600 mb-1">금액 (원)</label>
                  <input
                    type="number"
                    min={1}
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    placeholder="예: 500000"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <button
                  onClick={handleAdd}
                  disabled={saving || !newAmount}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>{saving ? '저장 중...' : '예산 추가'}</span>
                </button>
              </div>
            </div>}
          </>
        )}
      </div>
    </Layout>
  );
}
