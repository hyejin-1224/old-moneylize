import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import { ChevronLeft, ChevronRight, Wallet, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import Layout from '../components/Layout.js';
import { getMonthlySummary, getCategoryStats, getTrend, getMemberStats } from '../api/statsApi.js';
import { getBudgetStatus } from '../api/budgetApi.js';
import type { MonthlySummary, CategoryStatItem, TrendItem, MemberStatItem } from '../api/statsApi.js';
import type { BudgetStatus } from '../api/budgetApi.js';

const PIE_COLORS = [
  '#6366f1', '#f43f5e', '#f59e0b', '#10b981', '#3b82f6',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#84cc16',
];

function formatAmount(n: number) {
  return n.toLocaleString('ko-KR') + '원';
}

function trendLabel(year: number, month: number) {
  return `${String(year).slice(2)}/${String(month).padStart(2, '0')}`;
}

function ProgressBar({ percentage, isOver }: { percentage: number; isOver?: boolean }) {
  const pct = Math.min(percentage, 100);
  const color = isOver || percentage >= 100
    ? 'bg-rose-500'
    : percentage >= 80
    ? 'bg-amber-400'
    : 'bg-indigo-500';
  return (
    <div className="w-full bg-slate-100 rounded-full h-2">
      <div
        className={`h-2 rounded-full transition-all ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function OverviewPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [trendMonths, setTrendMonths] = useState(6);

  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [catStats, setCatStats] = useState<CategoryStatItem[]>([]);
  const [trend, setTrend] = useState<TrendItem[]>([]);
  const [members, setMembers] = useState<MemberStatItem[]>([]);
  const [budgetStatus, setBudgetStatus] = useState<BudgetStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId) return;
    setLoading(true);
    Promise.all([
      getMonthlySummary(groupId, year, month),
      getCategoryStats(groupId, year, month, 'EXPENSE'),
      getTrend(groupId, trendMonths),
      getMemberStats(groupId, year, month),
      getBudgetStatus(groupId, year, month),
    ])
      .then(([s, c, t, m, b]) => {
        setSummary(s);
        setCatStats(c.items);
        setTrend(t.data);
        setMembers(m.items);
        setBudgetStatus(b);
      })
      .finally(() => setLoading(false));
  }, [groupId, year, month, trendMonths]);

  function prevMonth() {
    if (month === 1) { setYear((y) => y - 1); setMonth(12); }
    else setMonth((m) => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setYear((y) => y + 1); setMonth(1); }
    else setMonth((m) => m + 1);
  }

  const trendData = trend.map((t) => ({
    name: trendLabel(t.year, t.month),
    수입: t.income,
    지출: t.expense,
  }));

  const memberData = members.map((m) => ({
    name: m.user.name,
    지출: m.amount,
  }));

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Month nav */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800">통계 대시보드</h2>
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

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
                <div className="bg-blue-100 p-3 rounded-2xl flex-shrink-0">
                  <Wallet className="text-blue-600 w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">이번 달 잔액</p>
                  <h3 className="text-lg font-bold text-slate-800">{formatAmount(summary?.balance ?? 0)}</h3>
                </div>
              </div>
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
                <div className="bg-green-100 p-3 rounded-2xl flex-shrink-0">
                  <ArrowUpRight className="text-green-600 w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">수입</p>
                  <h3 className="text-lg font-bold text-green-600">+{formatAmount(summary?.income ?? 0)}</h3>
                </div>
              </div>
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
                <div className="bg-rose-100 p-3 rounded-2xl flex-shrink-0">
                  <ArrowDownRight className="text-rose-600 w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">지출</p>
                  <h3 className="text-lg font-bold text-rose-600">-{formatAmount(summary?.expense ?? 0)}</h3>
                </div>
              </div>
            </div>

            {/* Budget status */}
            {budgetStatus &&
              (budgetStatus.total.budget > 0 || budgetStatus.categories.length > 0) && (
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-3">
                <h3 className="font-bold text-slate-800">예산 현황</h3>

                {budgetStatus.total.budget > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">전체 예산</span>
                      <span className="font-semibold text-slate-800">
                        {formatAmount(budgetStatus.total.spent)} / {formatAmount(budgetStatus.total.budget)}
                        <span className="text-xs text-slate-400 ml-1">({budgetStatus.total.percentage}%)</span>
                      </span>
                    </div>
                    <ProgressBar percentage={budgetStatus.total.percentage} />
                  </div>
                )}

                {budgetStatus.categories.map((c) => (
                  <div key={c.category?.id ?? 'unbudgeted'} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">
                        {c.category?.icon} {c.category?.name}
                      </span>
                      {c.noBudget ? (
                        <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                          예산 없음 · {formatAmount(c.spent)} 지출
                        </span>
                      ) : (
                        <span className={`font-semibold ${c.isOver ? 'text-rose-600' : 'text-slate-800'}`}>
                          {formatAmount(c.spent)} / {formatAmount(c.budget)}
                          <span className="text-xs text-slate-400 ml-1">({c.percentage}%)</span>
                          {c.isOver && <span className="ml-1 text-xs text-rose-500">초과!</span>}
                        </span>
                      )}
                    </div>
                    {!c.noBudget && <ProgressBar percentage={c.percentage} isOver={c.isOver} />}
                  </div>
                ))}
              </div>
            )}

            {/* Pie chart + category list */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
                <h3 className="font-bold text-slate-800 mb-4">카테고리별 지출</h3>
                {catStats.length === 0 ? (
                  <p className="text-center text-slate-400 py-8 text-sm">지출 내역이 없습니다</p>
                ) : (
                  <div className="flex flex-col items-center space-y-4">
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={catStats}
                          dataKey="amount"
                          nameKey={(d: CategoryStatItem) => d.category.name}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                        >
                          {catStats.map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, _name, props) => [
                            formatAmount(Number(value)),
                            (props.payload as CategoryStatItem | undefined)?.category.name ?? '',
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="w-full space-y-2">
                      {catStats.slice(0, 5).map((item, i) => (
                        <div key={item.category.id} className="flex items-center justify-between text-sm">
                          <div className="flex items-center space-x-2">
                            <span
                              className="w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                            />
                            <span className="text-slate-600">{item.category.icon} {item.category.name}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-semibold text-slate-800">{formatAmount(item.amount)}</span>
                            <span className="text-xs text-slate-400 ml-1">({item.percentage}%)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Member bar chart (2+ members) */}
              {members.length >= 2 ? (
                <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-slate-800 mb-4">멤버별 지출</h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={memberData} barSize={40}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickFormatter={(v) => (Number(v) >= 10000 ? `${Math.floor(Number(v) / 10000)}만` : String(v))}
                      />
                      <Tooltip formatter={(v) => formatAmount(Number(v))} />
                      <Bar dataKey="지출" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-center">
                  <p className="text-slate-400 text-sm">멤버가 2명 이상이면 비교 차트가 표시됩니다</p>
                </div>
              )}
            </div>

            {/* Trend line chart */}
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">수입/지출 추이</h3>
                <div className="flex space-x-1">
                  {[3, 6, 12].map((m) => (
                    <button
                      key={m}
                      onClick={() => setTrendMonths(m)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        trendMonths === m
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {m}개월
                    </button>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickFormatter={(v: number) => (v >= 10000 ? `${Math.floor(v / 10000)}만` : String(v))}
                  />
                  <Tooltip formatter={(v) => formatAmount(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="수입" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="지출" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
