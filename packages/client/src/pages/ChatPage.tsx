import { useEffect, useRef, KeyboardEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Send, Loader2, Bot, User, Wrench, TrendingUp, TrendingDown } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Layout from '../components/Layout.js';
import { useChat } from '../hooks/useChat.js';
import type { ChatMessage } from '../hooks/useChat.js';

// ─── Renderers ────────────────────────────────────────────────────────────────

interface Transaction {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  amount: number;
  category: { id: string; name: string; icon?: string };
  date: string;
  memo: string | null;
}

interface MonthlyStats {
  year: number;
  month: number;
  totalIncome: number;
  totalExpense: number;
  net: number;
  categories: { id: string; name: string; amount: number; ratio: number }[];
  expenseChange: number | null;
}

interface Report {
  year: number;
  month: number;
  persona: { name: string; description: string };
  stats: MonthlyStats;
}

function formatAmount(amount: number) {
  return amount.toLocaleString('ko-KR') + '원';
}

function TransactionCard({ tx }: { tx: Transaction }) {
  const isExpense = tx.type === 'EXPENSE';
  return (
    <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="text-xl">{tx.category.icon ?? (isExpense ? '💸' : '💰')}</span>
        <div>
          <p className="text-sm font-semibold text-slate-800">{tx.category.name}</p>
          {tx.memo && <p className="text-xs text-slate-400">{tx.memo}</p>}
          <p className="text-xs text-slate-400">{new Date(tx.date).toLocaleDateString('ko-KR')}</p>
        </div>
      </div>
      <span
        className={`text-sm font-bold ${isExpense ? 'text-rose-500' : 'text-emerald-600'}`}
      >
        {isExpense ? '-' : '+'}{formatAmount(tx.amount)}
      </span>
    </div>
  );
}

function TransactionTable({ transactions }: { transactions: Transaction[] }) {
  if (transactions.length === 0) {
    return <p className="text-sm text-slate-400 italic">거래 내역이 없습니다.</p>;
  }
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 text-slate-500 text-xs">
            <th className="px-3 py-2 text-left">날짜</th>
            <th className="px-3 py-2 text-left">카테고리</th>
            <th className="px-3 py-2 text-left">메모</th>
            <th className="px-3 py-2 text-right">금액</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
              <td className="px-3 py-2 text-slate-500">
                {new Date(tx.date).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}
              </td>
              <td className="px-3 py-2 font-medium text-slate-700">{tx.category.name}</td>
              <td className="px-3 py-2 text-slate-400 max-w-[120px] truncate">{tx.memo ?? '-'}</td>
              <td
                className={`px-3 py-2 text-right font-semibold ${
                  tx.type === 'EXPENSE' ? 'text-rose-500' : 'text-emerald-600'
                }`}
              >
                {tx.type === 'EXPENSE' ? '-' : '+'}{formatAmount(tx.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatsCard({ stats }: { stats: MonthlyStats }) {
  return (
    <div className="space-y-3">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-emerald-50 rounded-xl p-3">
          <p className="text-xs text-emerald-600 font-medium">수입</p>
          <p className="text-base font-bold text-emerald-700">{formatAmount(stats.totalIncome)}</p>
        </div>
        <div className="bg-rose-50 rounded-xl p-3">
          <p className="text-xs text-rose-500 font-medium">지출</p>
          <p className="text-base font-bold text-rose-600">{formatAmount(stats.totalExpense)}</p>
        </div>
      </div>

      {/* Net */}
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl">
        {stats.net >= 0 ? (
          <TrendingUp className="w-4 h-4 text-emerald-500" />
        ) : (
          <TrendingDown className="w-4 h-4 text-rose-500" />
        )}
        <span className="text-sm text-slate-600">순수익</span>
        <span
          className={`ml-auto text-sm font-bold ${stats.net >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}
        >
          {stats.net >= 0 ? '+' : ''}{formatAmount(stats.net)}
        </span>
        {stats.expenseChange !== null && (
          <span className="text-xs text-slate-400">
            (전월比 {stats.expenseChange >= 0 ? '+' : ''}{stats.expenseChange}%)
          </span>
        )}
      </div>

      {/* Category breakdown */}
      {stats.categories.length > 0 && (
        <div className="space-y-1">
          {stats.categories.slice(0, 5).map((cat) => (
            <div key={cat.id} className="flex items-center gap-2">
              <span className="text-xs text-slate-500 w-20 truncate">{cat.name}</span>
              <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                <div
                  className="bg-indigo-400 h-1.5 rounded-full"
                  style={{ width: `${cat.ratio}%` }}
                />
              </div>
              <span className="text-xs text-slate-500 w-10 text-right">{cat.ratio}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface BudgetStatusData {
  total: { budget: number; spent: number; remaining: number; percentage: number };
  categories: Array<{
    category: { id: string; name: string; icon?: string } | null;
    budget: number;
    spent: number;
    remaining: number;
    percentage: number;
    isOver: boolean;
  }>;
}

function BudgetStatusCard({ status }: { status: BudgetStatusData }) {
  if (status.total.budget === 0) {
    return (
      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-amber-700">
        설정된 예산이 없습니다. 예산 페이지에서 예산을 설정해보세요.
      </div>
    );
  }
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 space-y-3">
      {/* Total */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-700">전체 예산</span>
          <span
            className={`font-bold ${
              status.total.percentage >= 100
                ? 'text-rose-600'
                : status.total.percentage >= 80
                ? 'text-amber-600'
                : 'text-indigo-600'
            }`}
          >
            {status.total.percentage}%
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${
              status.total.percentage >= 100
                ? 'bg-rose-500'
                : status.total.percentage >= 80
                ? 'bg-amber-400'
                : 'bg-indigo-500'
            }`}
            style={{ width: `${Math.min(status.total.percentage, 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-slate-400">
          <span>지출 {formatAmount(status.total.spent)}</span>
          <span>예산 {formatAmount(status.total.budget)}</span>
        </div>
      </div>

      {/* Categories */}
      {status.categories.length > 0 && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          {status.categories.map((c) => (
            <div key={c.category?.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className={`flex items-center gap-1 ${c.isOver ? 'font-semibold text-rose-600' : 'text-slate-600'}`}>
                  {c.category?.icon} {c.category?.name}
                  {c.isOver && (
                    <span className="bg-rose-100 text-rose-600 px-1.5 py-0.5 rounded-full text-[10px]">
                      초과
                    </span>
                  )}
                </span>
                <span className="text-slate-400">
                  {formatAmount(c.spent)} / {formatAmount(c.budget)}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5">
                <div
                  className={`h-1.5 rounded-full ${
                    c.isOver ? 'bg-rose-500' : c.percentage >= 80 ? 'bg-amber-400' : 'bg-indigo-400'
                  }`}
                  style={{ width: `${Math.min(c.percentage, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PersonaReport({ report }: { report: Report }) {
  return (
    <div className="space-y-3">
      {/* Persona card */}
      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 rounded-xl p-4">
        <p className="text-lg font-black text-indigo-800">{report.persona.name}</p>
        <p className="text-sm text-indigo-600 mt-1">{report.persona.description}</p>
        <p className="text-xs text-slate-400 mt-2">
          {report.year}년 {report.month}월 리포트
        </p>
      </div>
      <StatsCard stats={report.stats} />
    </div>
  );
}

// ─── Message Bubble ────────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';

  // Determine what rich content to render
  const richContent = (() => {
    if (msg.toolsUsed.length === 0) return null;

    if (msg.toolsUsed.includes('generateReport')) {
      const reportData = msg.toolResults['generateReport'] as Report | undefined;
      if (reportData) return <PersonaReport report={reportData} />;
    }

    if (msg.toolsUsed.includes('getStats') && !msg.toolsUsed.includes('generateReport')) {
      const statsData = msg.toolResults['getStats'] as MonthlyStats | undefined;
      if (statsData) return <StatsCard stats={statsData} />;
    }

    if (msg.toolsUsed.includes('getTransactions')) {
      const txData = msg.toolResults['getTransactions'] as
        | { transactions: Transaction[] }
        | undefined;
      if (txData) return <TransactionTable transactions={txData.transactions} />;
    }

    if (msg.toolsUsed.includes('addTransaction')) {
      const addData = msg.toolResults['addTransaction'] as
        | { transaction: Transaction }
        | undefined;
      if (addData) return <TransactionCard tx={addData.transaction} />;
    }

    if (msg.toolsUsed.includes('getBudgetStatus')) {
      const budgetData = msg.toolResults['getBudgetStatus'] as BudgetStatusData | undefined;
      if (budgetData) return <BudgetStatusCard status={budgetData} />;
    }

    return null;
  })();

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          isUser ? 'bg-indigo-100' : 'bg-indigo-600 shadow-lg shadow-indigo-100'
        }`}
      >
        {isUser ? (
          <User className="w-4 h-4 text-indigo-600" />
        ) : (
          <Bot className="w-4 h-4 text-white" />
        )}
      </div>

      {/* Bubble */}
      <div className={`max-w-[80%] space-y-2 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
            isUser
              ? 'bg-indigo-600 text-white rounded-tr-sm'
              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
          }`}
        >
          {msg.isStreaming ? (
            <span className="flex items-center gap-1.5 text-slate-400">
              <Loader2 className="w-3 h-3 animate-spin" />
              생각하는 중...
            </span>
          ) : isUser ? (
            <span className="whitespace-pre-wrap">{msg.content}</span>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <p className="font-bold text-base text-slate-800 mb-1">{children}</p>
                ),
                h2: ({ children }) => (
                  <p className="font-bold text-sm text-slate-800 mb-1">{children}</p>
                ),
                h3: ({ children }) => (
                  <p className="font-semibold text-sm text-slate-700 mb-0.5">{children}</p>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-slate-800">{children}</strong>
                ),
                em: ({ children }) => <em className="italic text-slate-600">{children}</em>,
                ul: ({ children }) => (
                  <ul className="list-disc list-inside space-y-0.5 my-1">{children}</ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside space-y-0.5 my-1">{children}</ol>
                ),
                li: ({ children }) => <li className="text-sm text-slate-700">{children}</li>,
                p: ({ children }) => <p className="mb-1 last:mb-0">{children}</p>,
                code: ({ children, className }) => {
                  const isBlock = className?.includes('language-');
                  return isBlock ? (
                    <code className="block bg-slate-100 rounded-lg px-3 py-2 text-xs font-mono my-1 overflow-x-auto">
                      {children}
                    </code>
                  ) : (
                    <code className="bg-slate-100 rounded px-1 py-0.5 text-xs font-mono">
                      {children}
                    </code>
                  );
                },
                pre: ({ children }) => <pre className="my-1">{children}</pre>,
                table: ({ children }) => (
                  <div className="overflow-x-auto my-2">
                    <table className="text-xs border-collapse w-full">{children}</table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-slate-50 text-slate-500">{children}</thead>
                ),
                th: ({ children }) => (
                  <th className="border border-slate-200 px-2 py-1 text-left font-semibold">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="border border-slate-200 px-2 py-1">{children}</td>
                ),
              }}
            >
              {msg.content}
            </ReactMarkdown>
          )}
        </div>

        {/* Rich content below the bubble */}
        {!msg.isStreaming && richContent && (
          <div className="w-full">{richContent}</div>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function ChatPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { messages, input, setInput, sendMessage, isLoading, activeTools, historyLoaded } =
    useChat(groupId!);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <Layout>
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        {/* Header */}
        <div className="mb-4">
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-600" />
            AI 가계부 도우미
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            자연어로 거래를 등록하고 분석해보세요
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-4">
          {!historyLoaded ? (
            <div className="flex justify-center pt-10">
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center gap-4 pb-10">
              <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center">
                <Bot className="w-8 h-8 text-indigo-600" />
              </div>
              <div>
                <p className="font-semibold text-slate-700">무엇을 도와드릴까요?</p>
                <p className="text-sm text-slate-400 mt-1">아래 예시처럼 자연어로 입력해보세요</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                {[
                  '어제 치킨 25000원 먹었어',
                  '이번 달 내역 보여줘',
                  '이번 달 식비 얼마야?',
                  '이번 달 리포트 만들어줘',
                ].map((ex) => (
                  <button
                    key={ex}
                    onClick={() => sendMessage(ex)}
                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 transition-colors text-left"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)
          )}

          {/* Active tools indicator */}
          {activeTools.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-400 pl-11">
              <Wrench className="w-3 h-3 animate-pulse text-indigo-400" />
              {activeTools.map((t) => (
                <span key={t} className="bg-indigo-50 text-indigo-500 px-2 py-0.5 rounded-full">
                  {t}
                </span>
              ))}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-slate-200 pt-4">
          <div className="flex gap-2 items-end bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm focus-within:border-indigo-300 focus-within:shadow-indigo-50 focus-within:shadow-md transition-all">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="자연어로 입력하세요 (예: 어제 치킨 25000원 먹었어)"
              rows={1}
              className="flex-1 resize-none outline-none text-sm text-slate-800 placeholder-slate-400 bg-transparent max-h-32"
              style={{ height: 'auto' }}
              onInput={(e) => {
                const el = e.currentTarget;
                el.style.height = 'auto';
                el.style.height = `${el.scrollHeight}px`;
              }}
              disabled={isLoading}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={isLoading || !input.trim()}
              className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 text-white animate-spin" />
              ) : (
                <Send className="w-4 h-4 text-white" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-400 text-center mt-2">Enter로 전송 · Shift+Enter 줄바꿈</p>
        </div>
      </div>
    </Layout>
  );
}
