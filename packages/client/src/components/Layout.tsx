import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Tag,
  LogOut,
  Menu,
  X,
  Bot,
  MessageCircle,
  BarChart2,
  PiggyBank,
  Settings,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { groupId } = useParams<{ groupId?: string }>();
  const location = useLocation();

  const navItems = [
    {
      id: 'dashboard',
      icon: LayoutDashboard,
      label: '거래 내역',
      href: groupId ? `/dashboard/${groupId}` : '/groups',
    },
    {
      id: 'overview',
      icon: BarChart2,
      label: '통계',
      href: groupId ? `/dashboard/${groupId}/overview` : '/groups',
    },
    {
      id: 'budget',
      icon: PiggyBank,
      label: '예산',
      href: groupId ? `/dashboard/${groupId}/budget` : '/groups',
    },
    {
      id: 'categories',
      icon: Tag,
      label: '카테고리',
      href: groupId ? `/dashboard/${groupId}/categories` : '/groups',
    },
    {
      id: 'chat',
      icon: MessageCircle,
      label: 'AI 챗봇',
      href: groupId ? `/dashboard/${groupId}/chat` : '/groups',
    },
    {
      id: 'settings',
      icon: Settings,
      label: '그룹 설정',
      href: groupId ? `/dashboard/${groupId}/settings` : '/groups',
    },
    {
      id: 'groups',
      icon: Users,
      label: '그룹 관리',
      href: '/groups',
    },
  ];

  function isActive(href: string) {
    return location.pathname === href;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex fixed inset-y-0 left-0 flex-col bg-white border-r border-slate-200 z-50 transition-all duration-300 ${
          sidebarOpen ? 'w-64' : 'w-20'
        }`}
      >
        {/* Logo */}
        <div className="p-5 flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100 flex-shrink-0">
            <Bot className="text-white w-6 h-6" />
          </div>
          {sidebarOpen && (
            <span className="font-black text-xl tracking-tight text-indigo-950">Monelyze</span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.id}
              to={item.href}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                isActive(item.href)
                  ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                  : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span className="font-semibold text-sm">{item.label}</span>}
            </Link>
          ))}
        </nav>

        {/* Bottom */}
        <div className="p-4 space-y-3">
          {sidebarOpen && user && (
            <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-400 font-medium">로그인 중</p>
              <p className="text-sm font-semibold text-slate-700 truncate">{user.name}</p>
            </div>
          )}
          <button
            onClick={logout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span className="font-semibold text-sm">로그아웃</span>}
          </button>
        </div>
      </aside>

      {/* Mobile: sidebar overlay */}
      {mobileMenuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 bg-black/40 z-40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="lg:hidden fixed inset-y-0 left-0 w-64 flex flex-col bg-white border-r border-slate-200 z-50">
            <div className="p-5 flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100">
                  <Bot className="text-white w-6 h-6" />
                </div>
                <span className="font-black text-xl tracking-tight text-indigo-950">Monelyze</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                    isActive(item.href)
                      ? 'bg-indigo-50 text-indigo-700 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-semibold text-sm">{item.label}</span>
                </Link>
              ))}
            </nav>
            <div className="p-4 space-y-3">
              {user && (
                <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs text-slate-400 font-medium">로그인 중</p>
                  <p className="text-sm font-semibold text-slate-700">{user.name}</p>
                </div>
              )}
              <button
                onClick={logout}
                className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span className="font-semibold text-sm">로그아웃</span>
              </button>
            </div>
          </aside>
        </>
      )}

      {/* Main */}
      <main
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'
        }`}
      >
        {/* Top header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 md:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* Mobile hamburger */}
            <button
              className="lg:hidden p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            {/* Desktop sidebar toggle */}
            <button
              className="hidden lg:flex p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              onClick={() => setSidebarOpen((v) => !v)}
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Mobile: Bottom nav links */}
          <nav className="lg:hidden flex items-center space-x-1">
            {navItems.slice(0, 2).map((item) => (
              <Link
                key={item.id}
                to={item.href}
                className={`p-2 rounded-lg transition-colors ${
                  isActive(item.href) ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400'
                }`}
              >
                <item.icon className="w-5 h-5" />
              </Link>
            ))}
          </nav>

          <div className="flex items-center space-x-2">
            {user && (
              <span className="hidden md:block text-sm font-medium text-slate-600">{user.name}</span>
            )}
            <div className="w-9 h-9 bg-indigo-100 rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-indigo-700">
                {user?.name?.charAt(0) ?? 'U'}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 p-4 md:p-6 lg:p-8">{children}</div>
      </main>

      {/* Background decoration */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-50 rounded-full blur-[120px] opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-blue-50 rounded-full blur-[100px] opacity-50" />
      </div>
    </div>
  );
}
