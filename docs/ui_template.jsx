import React, { useState, useEffect, useRef } from 'react'
import {
  MessageSquare,
  LayoutDashboard,
  Users,
  PieChart,
  Settings,
  Plus,
  Send,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Bot,
  User,
  CheckCircle2,
} from 'lucide-react'

const App = () => {
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [isSidebarOpen, setSidebarOpen] = useState(true)
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      content:
        '안녕하세요! 오늘 지출한 내용을 말씀해 주시면 제가 바로 정리해 드릴게요. (예: "오늘 점심으로 파스타 15,000원 썼어")',
    },
  ])
  const [inputValue, setInputValue] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [authMode, setAuthMode] = useState('login') // login, signup

  // Mock Data
  const [transactions, setTransactions] = useState([
    {
      id: 1,
      date: '2024-05-20',
      category: '식비',
      title: '점심 식사',
      amount: -15000,
      type: 'expense',
    },
    {
      id: 2,
      date: '2024-05-19',
      category: '교통',
      title: '버스 충전',
      amount: -20000,
      type: 'expense',
    },
    { id: 3, date: '2024-05-18', category: '수입', title: '월급', amount: 3500000, type: 'income' },
    {
      id: 4,
      date: '2024-05-18',
      category: '쇼핑',
      title: '운동화 구매',
      amount: -89000,
      type: 'expense',
    },
  ])

  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const handleSendMessage = (e) => {
    e.preventDefault()
    if (!inputValue.trim()) return

    const userMessage = { id: Date.now(), type: 'user', content: inputValue }
    setMessages((prev) => [...prev, userMessage])
    setInputValue('')

    // Simulate AI Processing
    setTimeout(() => {
      let botResponse = ''
      if (inputValue.includes('파스타') || inputValue.includes('원')) {
        const amountMatch = inputValue.match(/\d+/g)
        const amount = amountMatch ? parseInt(amountMatch.join('')) : 15000

        botResponse = `확인했습니다! [식비] 카테고리에 ${amount.toLocaleString()}원을 기록했습니다. 이번 달 식비 예산의 45%를 사용하셨어요.`

        // Add transaction
        setTransactions((prev) => [
          {
            id: Date.now(),
            date: new Date().toISOString().split('T')[0],
            category: '식비',
            title: 'AI 기록 지출',
            amount: -amount,
            type: 'expense',
          },
          ...prev,
        ])
      } else {
        botResponse = '이해했습니다. 분석 리포트에 반영할게요. 추가로 궁금한 점이 있으신가요?'
      }

      setMessages((prev) => [...prev, { id: Date.now() + 1, type: 'bot', content: botResponse }])
    }, 1000)
  }

  const LoginView = () => (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden">
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Bot className="text-white w-10 h-10" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">
            {authMode === 'login' ? '환영합니다!' : '계정 만들기'}
          </h2>
          <p className="text-slate-500 text-center mb-8">AI와 함께하는 똑똑한 자산 관리</p>

          <form className="space-y-4">
            {authMode === 'signup' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">이름</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  placeholder="홍길동"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">이메일</label>
              <input
                type="email"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="example@email.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">비밀번호</label>
              <input
                type="password"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="••••••••"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsLoggedIn(true)}
              className="w-full bg-indigo-600 text-white font-semibold py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
            >
              {authMode === 'login' ? '로그인' : '회원가입'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
              className="text-indigo-600 text-sm font-medium hover:underline"
            >
              {authMode === 'login'
                ? '아직 계정이 없으신가요? 가입하기'
                : '이미 계정이 있으신가요? 로그인'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  const Dashboard = () => (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="bg-blue-100 p-3 rounded-2xl">
            <Wallet className="text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-slate-500">전체 자산</p>
            <h3 className="text-xl font-bold text-slate-800">₩ 12,450,000</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="bg-green-100 p-3 rounded-2xl">
            <ArrowUpRight className="text-green-600" />
          </div>
          <div>
            <p className="text-sm text-slate-500">이번 달 수입</p>
            <h3 className="text-xl font-bold text-slate-800 text-green-600">₩ 3,500,000</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="bg-rose-100 p-3 rounded-2xl">
            <ArrowDownRight className="text-rose-600" />
          </div>
          <div>
            <p className="text-sm text-slate-500">이번 달 지출</p>
            <h3 className="text-xl font-bold text-slate-800 text-rose-600">₩ 1,240,000</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-slate-800 text-lg">최근 내역</h3>
            <button className="text-sm text-indigo-600 font-medium">전체보기</button>
          </div>
          <div className="space-y-4">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-xl transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${t.type === 'income' ? 'bg-green-50 text-green-600' : 'bg-rose-50 text-rose-600'}`}
                  >
                    {t.category[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{t.title}</p>
                    <p className="text-xs text-slate-400">
                      {t.date} • {t.category}
                    </p>
                  </div>
                </div>
                <p
                  className={`font-bold ${t.type === 'income' ? 'text-green-600' : 'text-slate-800'}`}
                >
                  {t.amount > 0 ? '+' : ''}
                  {t.amount.toLocaleString()}원
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* AI Insight Card */}
        <div className="bg-indigo-900 text-white p-8 rounded-3xl shadow-lg relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center space-x-2 mb-4">
              <Bot className="w-5 h-5 text-indigo-300" />
              <span className="text-sm font-medium text-indigo-200 uppercase tracking-wider">
                AI Insight
              </span>
            </div>
            <h3 className="text-2xl font-bold mb-4">
              "식비 지출이 지난달 대비
              <br /> 15% 감소했어요! 잘하고 계시네요."
            </h3>
            <p className="text-indigo-200 text-sm mb-6 leading-relaxed">
              현재 소비 패턴을 유지하면 이번 달 목표 저축액인 150만원을 충분히 달성할 수 있습니다.
              외식 빈도를 조금만 더 줄여보세요.
            </p>
            <button className="bg-white text-indigo-900 font-bold px-6 py-3 rounded-xl flex items-center space-x-2 hover:bg-indigo-50 transition-colors">
              <span>리포트 상세보기</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          {/* Decorative background shape */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-800 rounded-full -mr-20 -mt-20 opacity-50 blur-3xl"></div>
        </div>
      </div>
    </div>
  )

  const GroupsView = () => (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">그룹 관리</h2>
          <p className="text-slate-500">가족, 연인과 함께 가계부를 공유하세요</p>
        </div>
        <button className="bg-indigo-600 text-white px-4 py-2 rounded-xl flex items-center space-x-2 font-medium">
          <Plus className="w-4 h-4" />
          <span>새 그룹 만들기</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-slate-200 p-6 rounded-2xl hover:border-indigo-300 transition-colors group cursor-pointer">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-100 p-3 rounded-xl">
              <Users className="text-orange-600" />
            </div>
            <span className="bg-orange-50 text-orange-600 text-xs font-bold px-2 py-1 rounded-full uppercase">
              Family
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">우리집 가계부</h3>
          <div className="flex -space-x-2 mb-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-[10px] font-bold"
              >
                U{i}
              </div>
            ))}
          </div>
          <div className="pt-4 border-t border-slate-100 flex justify-between text-sm">
            <span className="text-slate-500">이번 달 공동 지출</span>
            <span className="font-bold text-slate-800">₩ 2,450,000</span>
          </div>
        </div>

        <div className="border border-slate-100 p-6 rounded-2xl flex items-center justify-center border-dashed border-2 hover:border-slate-300 transition-all cursor-pointer">
          <div className="text-center">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-2 text-slate-400">
              <Plus />
            </div>
            <p className="text-sm font-medium text-slate-400">그룹 초대 수락하기</p>
          </div>
        </div>
      </div>
    </div>
  )

  const AnalysisView = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">소비 분석 리포트</h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
              카테고리 비율
            </p>
            <div className="space-y-4">
              {[
                { label: '식비', percent: 45, color: 'bg-indigo-500' },
                { label: '주거/통신', percent: 25, color: 'bg-blue-400' },
                { label: '쇼핑', percent: 15, color: 'bg-rose-400' },
                { label: '교통', percent: 10, color: 'bg-orange-400' },
                { label: '기타', percent: 5, color: 'bg-slate-300' },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{item.label}</span>
                    <span className="text-slate-500">{item.percent}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`${item.color} h-full`}
                      style={{ width: `${item.percent}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
              주간 지출 추이
            </p>
            <div className="h-64 flex items-end justify-between px-4 pb-2 border-l border-b border-slate-100">
              {[60, 45, 90, 65, 80, 55, 75].map((h, i) => (
                <div
                  key={i}
                  className="w-8 bg-indigo-100 rounded-t-lg relative group transition-all hover:bg-indigo-500 cursor-pointer"
                  style={{ height: `${h}%` }}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                    {h * 10}k
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between px-4 mt-2 text-[10px] font-bold text-slate-400">
              <span>MON</span>
              <span>TUE</span>
              <span>WED</span>
              <span>THU</span>
              <span>FRI</span>
              <span>SAT</span>
              <span>SUN</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <TrendingUp className="text-indigo-600 w-5 h-5" />
          AI 자산 최적화 제안
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-sm font-bold text-slate-800 mb-1">파킹통장 변경 추천</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              현재 보유하신 여유자금 500만원을 연 3.5% 금리의 [미래뱅크 파킹통장]으로 옮기시면 매달
              약 14,000원의 이자 수익을 더 얻을 수 있습니다.
            </p>
          </div>
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-sm font-bold text-slate-800 mb-1">통신비 다이어트</p>
            <p className="text-xs text-slate-500 leading-relaxed">
              지난 3개월간 평균 데이터 사용량이 10GB 미만입니다. 현재 무제한 요금제(89,000원)에서
              알뜰폰 요금제(25,000원)로 변경 시 매월 6만원을 절약할 수 있습니다.
            </p>
          </div>
        </div>
      </div>
    </div>
  )

  if (!isLoggedIn) return <LoginView />

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 bg-white border-r border-slate-200 z-50 transition-all duration-300 ${isSidebarOpen ? 'w-64' : 'w-20'}`}
      >
        <div className="p-6 flex items-center space-x-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100">
            <Bot className="text-white w-6 h-6" />
          </div>
          {isSidebarOpen && (
            <span className="font-black text-xl tracking-tight text-indigo-950">AI Ledger</span>
          )}
        </div>

        <nav className="px-3 space-y-1">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: '대시보드' },
            { id: 'groups', icon: Users, label: '그룹 관리' },
            { id: 'analysis', icon: PieChart, label: '분석 리포트' },
            { id: 'settings', icon: Settings, label: '설정' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                currentPage === item.id
                  ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                  : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {isSidebarOpen && <span className="font-semibold">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-0 right-0 px-6">
          <button
            onClick={() => setIsLoggedIn(false)}
            className="w-full flex items-center space-x-3 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            {isSidebarOpen && <span className="font-semibold text-sm">로그아웃</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main
        className={`flex-1 transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} p-8 pb-32`}
      >
        {/* Header */}
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              {currentPage === 'dashboard' && '반가워요, 길동님! 👋'}
              {currentPage === 'groups' && '그룹 관리'}
              {currentPage === 'analysis' && '금융 리포트'}
              {currentPage === 'settings' && '환경 설정'}
            </h1>
            <p className="text-slate-500 text-sm">오늘의 금융 활동을 확인해보세요.</p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="w-10 h-10 bg-slate-200 rounded-full border-2 border-white shadow-sm flex items-center justify-center overflow-hidden">
              <User className="text-slate-500" />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="max-w-5xl mx-auto">
          {currentPage === 'dashboard' && <Dashboard />}
          {currentPage === 'groups' && <GroupsView />}
          {currentPage === 'analysis' && <AnalysisView />}
          {currentPage === 'settings' && (
            <div className="bg-white rounded-3xl p-12 text-center text-slate-400 border border-dashed border-2">
              환경 설정 기능은 준비 중입니다.
            </div>
          )}
        </div>
      </main>

      {/* Floating AI Chat Agent */}
      <div
        className={`fixed bottom-6 right-6 w-96 max-h-[500px] flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 z-[60] overflow-hidden transition-transform duration-500`}
      >
        {/* Chat Header */}
        <div className="bg-indigo-600 p-4 flex items-center justify-between text-white">
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 p-2 rounded-xl">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">금융 비서 AI</p>
              <div className="flex items-center space-x-1">
                <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-[10px] text-indigo-100">실시간 분석 중</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 min-h-[300px]"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                  msg.type === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none shadow-sm'
                }`}
              >
                {msg.content}
                {msg.type === 'bot' && (
                  <div className="mt-1 flex items-center space-x-1 opacity-50">
                    <CheckCircle2 className="w-3 h-3" />
                    <span className="text-[9px]">Verified by AI</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Chat Input */}
        <form
          onSubmit={handleSendMessage}
          className="p-3 bg-white border-t border-slate-100 flex items-center space-x-2"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="지출 내용을 말씀해 주세요..."
            className="flex-1 bg-slate-50 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
          />
          <button
            type="submit"
            className="bg-indigo-600 text-white p-2 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Background decoration */}
      <div className="fixed top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-50 rounded-full blur-[120px] opacity-60"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-blue-50 rounded-full blur-[100px] opacity-50"></div>
      </div>
    </div>
  )
}

export default App
