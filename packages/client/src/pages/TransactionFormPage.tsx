import { useState, useEffect, FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { listCategories, Category } from '../api/categoryApi.js';
import { createTransaction, getTransaction, updateTransaction } from '../api/transactionApi.js';

const KEYPAD_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '00', '0', '⌫'];

export default function TransactionFormPage() {
  const { groupId, transactionId } = useParams<{ groupId: string; transactionId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(transactionId);

  const [type, setType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [amountStr, setAmountStr] = useState('0');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [memo, setMemo] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!groupId) return;
    listCategories(groupId, type).then(({ categories: cats }) => {
      setCategories(cats);
      if (!isEdit && cats.length > 0) setCategoryId(cats[0].id);
    });
  }, [groupId, type, isEdit]);

  useEffect(() => {
    if (!isEdit || !transactionId || !groupId) return;
    getTransaction(groupId, transactionId).then(({ transaction: tx }) => {
      setType(tx.type);
      setAmountStr(String(tx.amount));
      setCategoryId(tx.category.id);
      setDate(tx.date.slice(0, 10));
      setMemo(tx.memo ?? '');
    });
  }, [isEdit, transactionId, groupId]);

  useEffect(() => {
    const t = searchParams.get('type');
    if (t === 'INCOME' || t === 'EXPENSE') setType(t);
  }, [searchParams]);

  function handleKeypad(key: string) {
    setAmountStr((prev) => {
      if (key === '⌫') {
        const next = prev.slice(0, -1);
        return next === '' ? '0' : next;
      }
      if (prev === '0') return key === '00' ? '0' : key;
      const next = prev + key;
      return next.length > 10 ? prev : next;
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const amount = parseInt(amountStr, 10);
    if (!amount || amount <= 0) {
      setError('금액을 입력해주세요');
      return;
    }
    if (!categoryId) {
      setError('카테고리를 선택해주세요');
      return;
    }
    setLoading(true);
    setError('');
    try {
      if (isEdit && transactionId) {
        await updateTransaction(groupId!, transactionId, {
          type,
          amount,
          categoryId,
          date,
          memo: memo || undefined,
        });
      } else {
        await createTransaction(groupId!, { type, amount, categoryId, date, memo: memo || undefined });
      }
      navigate(`/dashboard/${groupId}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '저장에 실패했습니다');
    } finally {
      setLoading(false);
    }
  }

  const formattedAmount = parseInt(amountStr || '0', 10).toLocaleString('ko-KR');

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-slate-100 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => navigate(`/dashboard/${groupId}`)}
          className="p-2 -ml-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-semibold text-slate-800">
          {isEdit ? '거래 수정' : '거래 추가'}
        </h1>
        <div className="w-9" />
      </header>

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
        {/* Type toggle */}
        <div className="flex bg-slate-50 border-b border-slate-100">
          {(['EXPENSE', 'INCOME'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`flex-1 py-3.5 text-sm font-semibold transition-colors ${
                type === t
                  ? t === 'EXPENSE'
                    ? 'text-rose-600 border-b-2 border-rose-500 bg-white'
                    : 'text-green-600 border-b-2 border-green-500 bg-white'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {t === 'EXPENSE' ? '지출' : '수입'}
            </button>
          ))}
        </div>

        {/* Amount display */}
        <div className="bg-white px-6 py-5 text-right border-b border-slate-100">
          <span
            className={`text-4xl font-bold ${
              type === 'EXPENSE' ? 'text-rose-500' : 'text-green-600'
            }`}
          >
            {type === 'EXPENSE' ? '-' : '+'}
            {formattedAmount}원
          </span>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-px bg-slate-100">
          {KEYPAD_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleKeypad(key)}
              className={`py-5 text-xl font-semibold bg-white hover:bg-slate-50 active:bg-slate-100 transition-colors ${
                key === '⌫' ? 'text-slate-400' : 'text-slate-800'
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        {/* Category */}
        <div className="p-5 border-b border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">카테고리</p>
          <div className="grid grid-cols-4 gap-2.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`flex flex-col items-center py-3 px-1 rounded-2xl border-2 transition-all ${
                  categoryId === cat.id
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-slate-100 bg-white hover:border-slate-200'
                }`}
              >
                <span className="text-2xl mb-1">{cat.icon ?? '📁'}</span>
                <span
                  className={`text-[11px] font-medium text-center leading-tight ${
                    categoryId === cat.id ? 'text-indigo-700' : 'text-slate-600'
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Date */}
        <div className="px-5 py-4 border-b border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">날짜</p>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 text-sm"
          />
        </div>

        {/* Memo */}
        <div className="px-5 py-4 border-b border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            메모 (선택)
          </p>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="메모를 입력하세요"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 text-sm placeholder:text-slate-300"
          />
        </div>

        {error && (
          <p className="mx-5 mt-3 text-sm text-rose-500 bg-rose-50 border border-rose-100 rounded-xl px-4 py-2.5">
            {error}
          </p>
        )}

        <div className="p-5 mt-auto">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? '저장 중...' : isEdit ? '수정 완료' : '저장하기'}
          </button>
        </div>
      </form>
    </div>
  );
}
