import { useState, useEffect } from 'react';
import { getDashboard } from '../api/dashboardApi.js';
import styles from './DashboardPage.module.css';

function buildMonthOptions() {
  const now = new Date();
  const endYear = now.getFullYear();
  const endMonth = now.getMonth() + 1;
  const startYear = endYear - 1;

  const options = [];
  for (let year = startYear; year <= endYear; year++) {
    const lastMonth = year === endYear ? endMonth : 12;
    for (let month = 1; month <= lastMonth; month++) {
      const yy = String(year).slice(2);
      const mm = String(month).padStart(2, '0');
      options.push({ value: `${yy}/${mm}`, label: `${year}년 ${month}월` });
    }
  }
  return options.reverse();
}

const MONTH_OPTIONS = buildMonthOptions();

const CATEGORY_COLORS = {
  식비: '#f97316',
  교통: '#3b82f6',
  주거: '#8b5cf6',
  자기계발: '#10b981',
  생활: '#ec4899',
  의료: '#ef4444',
  경조사: '#f59e0b',
  기타: '#94a3b8',
};

export default function DashboardPage() {
  const now = new Date();
  const defaultMonth = `${String(now.getFullYear()).slice(2)}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getDashboard(selectedMonth)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedMonth]);

  const totalExpense = data?.totalExpense ?? 0;
  const totalIncome = data?.totalIncome ?? 0;
  const categoryStats = data?.categoryStats ?? [];
  const maxAmount = Math.max(...categoryStats.map((c) => c.amount), 1);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>대시보드</h1>
        <select
          className={styles.monthSelect}
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
        >
          {MONTH_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </header>

      <div className={styles.content}>
        {loading && <p className={styles.status}>불러오는 중...</p>}
        {error && <p className={styles.statusError}>{error}</p>}

        {!loading && !error && (
          <>
            <div className={styles.summaryCards}>
              <div className={`${styles.card} ${styles.incomeCard}`}>
                <p className={styles.cardLabel}>수입</p>
                <p className={styles.cardAmount}>
                  {totalIncome.toLocaleString()}
                  <span className={styles.unit}>원</span>
                </p>
              </div>
              <div className={`${styles.card} ${styles.expenseCard}`}>
                <p className={styles.cardLabel}>지출</p>
                <p className={styles.cardAmount}>
                  {totalExpense.toLocaleString()}
                  <span className={styles.unit}>원</span>
                </p>
              </div>
              <div className={`${styles.card} ${styles.balanceCard}`}>
                <p className={styles.cardLabel}>잔액</p>
                <p className={`${styles.cardAmount} ${totalIncome - totalExpense >= 0 ? styles.positive : styles.negative}`}>
                  {(totalIncome - totalExpense).toLocaleString()}
                  <span className={styles.unit}>원</span>
                </p>
              </div>
            </div>

            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>카테고리별 지출</h2>
              {categoryStats.length === 0 ? (
                <p className={styles.empty}>이 달의 지출 내역이 없습니다.</p>
              ) : (
                <div className={styles.categoryList}>
                  {categoryStats.map((cat) => (
                    <div key={cat.category} className={styles.categoryRow}>
                      <div className={styles.categoryMeta}>
                        <span
                          className={styles.categoryDot}
                          style={{ background: CATEGORY_COLORS[cat.category] ?? '#94a3b8' }}
                        />
                        <span className={styles.categoryName}>{cat.category}</span>
                        <span className={styles.categoryPercent}>{cat.percent}%</span>
                      </div>
                      <div className={styles.barTrack}>
                        <div
                          className={styles.barFill}
                          style={{
                            width: `${(cat.amount / maxAmount) * 100}%`,
                            background: CATEGORY_COLORS[cat.category] ?? '#94a3b8',
                          }}
                        />
                      </div>
                      <span className={styles.categoryAmount}>
                        {cat.amount.toLocaleString()}원
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
