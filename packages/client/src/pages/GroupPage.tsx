import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Users, ChevronRight, LogOut, Share2, BarChart2 } from 'lucide-react';
import { listGroups, createGroup, inviteMember, Group, GroupType, MemberRole } from '../api/groupApi.js';
import { useAuth } from '../hooks/useAuth.js';

export default function GroupPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupType, setNewGroupType] = useState<GroupType>('SHARED');
  const [creating, setCreating] = useState(false);
  const [inviteGroupId, setInviteGroupId] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [error, setError] = useState('');

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    listGroups()
      .then(({ groups: g }) => setGroups(g))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreateGroup(e: FormEvent) {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    setCreating(true);
    setError('');
    try {
      const { group } = await createGroup(newGroupName.trim(), newGroupType);
      setGroups((prev) => [...prev, group]);
      setNewGroupName('');
      setNewGroupType('SHARED');
    } catch {
      setError('그룹 생성에 실패했습니다');
    } finally {
      setCreating(false);
    }
  }

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (!inviteGroupId || !inviteEmail.trim()) return;
    setError('');
    try {
      await inviteMember(inviteGroupId, inviteEmail.trim());
      const { groups: updated } = await listGroups();
      setGroups(updated);
      setInviteEmail('');
      setInviteGroupId(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '초대에 실패했습니다');
    }
  }

  function handleSelectGroup(groupId: string) {
    localStorage.setItem('selectedGroupId', groupId);
    navigate(`/dashboard/${groupId}`);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-100">
            <Bot className="text-white w-5 h-5" />
          </div>
          <span className="font-black text-lg tracking-tight text-indigo-950">Monelyze</span>
        </div>
        <div className="flex items-center space-x-3">
          {user && (
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                <span className="text-xs font-bold text-indigo-700">{user.name.charAt(0)}</span>
              </div>
              <span className="hidden sm:block text-sm font-medium text-slate-700">{user.name}</span>
            </div>
          )}
          <button
            onClick={logout}
            className="flex items-center space-x-1.5 px-3 py-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:block">로그아웃</span>
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 md:px-6 md:py-10">
        {/* Page heading */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-800">그룹 관리</h1>
          <p className="text-slate-500 text-sm mt-1">가족, 연인과 함께 가계부를 공유하세요</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Group grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
              {groups.map((g) => (
                <div
                  key={g.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer"
                  onClick={() => handleSelectGroup(g.id)}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="bg-indigo-100 p-3 rounded-xl">
                      <Users className="text-indigo-600 w-5 h-5" />
                    </div>
                    {(() => {
                      const myMember = g.members.find((m) => m.userId === user?.id);
                      const role: MemberRole = myMember?.role ?? 'MEMBER';
                      const roleLabel = role === 'OWNER' ? 'Owner' : role === 'ADMIN' ? 'Admin' : 'Member';
                      const roleColor =
                        role === 'OWNER'
                          ? 'text-amber-700 bg-amber-50'
                          : role === 'ADMIN'
                          ? 'text-indigo-600 bg-indigo-50'
                          : 'text-slate-500 bg-slate-100';
                      return (
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${roleColor}`}>
                          {roleLabel}
                        </span>
                      );
                    })()}
                  </div>

                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-slate-800">{g.name}</h3>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      g.type === 'COMPARE'
                        ? 'bg-violet-100 text-violet-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {g.type === 'COMPARE' ? '비교형' : '공유형'}
                    </span>
                  </div>

                  {/* Member avatars */}
                  <div className="flex -space-x-2 mb-4">
                    {g.members.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="w-8 h-8 rounded-full bg-indigo-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-indigo-700"
                        title={m.user.name}
                      >
                        {m.user.name.charAt(0)}
                      </div>
                    ))}
                    {g.members.length > 4 && (
                      <div className="w-8 h-8 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-500">
                        +{g.members.length - 4}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <span className="text-sm text-slate-500">멤버 {g.members.length}명</span>
                    <div className="flex items-center space-x-3">
                      {g.ownerId === user?.id && (
                        <button
                          className="text-xs text-indigo-600 font-medium border border-indigo-200 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInviteGroupId(g.id);
                            setInviteEmail('');
                            setError('');
                          }}
                        >
                          멤버 초대
                        </button>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                </div>
              ))}

              {/* Empty state placeholder */}
              {groups.length === 0 && (
                <div className="md:col-span-2 border-2 border-dashed border-slate-200 rounded-2xl p-12 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Users className="w-7 h-7 text-slate-400" />
                    </div>
                    <p className="text-slate-500 font-medium mb-1">아직 그룹이 없습니다</p>
                    <p className="text-sm text-slate-400">아래에서 새 그룹을 만들어보세요</p>
                  </div>
                </div>
              )}
            </div>

            {/* Create group form */}
            <div
              id="create-group-form"
              className="bg-white border border-slate-100 rounded-3xl shadow-sm p-6 md:p-8"
            >
              <h3 className="text-lg font-bold text-slate-800 mb-1">새 그룹 만들기</h3>
              <p className="text-sm text-slate-500 mb-6">그룹 이름과 유형을 선택하고 가계부를 시작하세요</p>

              {/* Group type selector */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <button
                  type="button"
                  onClick={() => setNewGroupType('SHARED')}
                  className={`flex flex-col items-start gap-2 p-4 rounded-2xl border-2 transition-all ${
                    newGroupType === 'SHARED'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Share2 className={`w-4 h-4 ${newGroupType === 'SHARED' ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span className={`font-semibold text-sm ${newGroupType === 'SHARED' ? 'text-blue-700' : 'text-slate-600'}`}>
                      공유형
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 text-left">가족, 동거 등 하나의 가계부를 함께 씁니다</p>
                </button>
                <button
                  type="button"
                  onClick={() => setNewGroupType('COMPARE')}
                  className={`flex flex-col items-start gap-2 p-4 rounded-2xl border-2 transition-all ${
                    newGroupType === 'COMPARE'
                      ? 'border-violet-500 bg-violet-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <BarChart2 className={`w-4 h-4 ${newGroupType === 'COMPARE' ? 'text-violet-600' : 'text-slate-400'}`} />
                    <span className={`font-semibold text-sm ${newGroupType === 'COMPARE' ? 'text-violet-700' : 'text-slate-600'}`}>
                      비교형
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 text-left">모임, 친구 등 각자 가계부를 쓰며 비교합니다</p>
                </button>
              </div>

              <form onSubmit={handleCreateGroup} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="그룹 이름 (예: 우리 가족 가계부)"
                  required
                  className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 placeholder:text-slate-300"
                />
                {error && !inviteGroupId && (
                  <p className="text-sm text-rose-500 sm:hidden">{error}</p>
                )}
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100 disabled:opacity-60 whitespace-nowrap"
                >
                  {creating ? '생성 중...' : '그룹 만들기'}
                </button>
              </form>
              {error && !inviteGroupId && (
                <p className="hidden sm:block text-sm text-rose-500 mt-3">{error}</p>
              )}
            </div>
          </>
        )}
      </div>

      {/* Invite modal */}
      {inviteGroupId && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setInviteGroupId(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-slate-800 mb-1">멤버 초대</h3>
            <p className="text-sm text-slate-500 mb-6">초대할 사용자의 이메일을 입력하세요</p>
            <form onSubmit={handleInvite} className="space-y-4">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="friend@example.com"
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 placeholder:text-slate-300"
              />
              {error && (
                <p className="text-sm text-rose-500 bg-rose-50 px-4 py-2.5 rounded-xl">{error}</p>
              )}
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 text-white font-semibold py-3 rounded-xl hover:bg-indigo-700 transition-colors"
                >
                  초대
                </button>
                <button
                  type="button"
                  onClick={() => setInviteGroupId(null)}
                  className="flex-1 bg-slate-100 text-slate-600 font-semibold py-3 rounded-xl hover:bg-slate-200 transition-colors"
                >
                  취소
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Background decoration */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-50 rounded-full blur-[120px] opacity-60" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-blue-50 rounded-full blur-[100px] opacity-50" />
      </div>
    </div>
  );
}
