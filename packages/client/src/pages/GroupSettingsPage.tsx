import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Crown, Shield, User, Trash2, LogOut, Pencil, Check, X } from 'lucide-react';
import {
  getGroup,
  listMembers,
  changeRole,
  removeMember,
  leaveGroup,
  updateGroup,
  deleteGroup,
  updateMemberSettings,
  Group,
  GroupMember,
  MemberRole,
} from '../api/groupApi.js';
import { useAuth } from '../hooks/useAuth.js';
import Layout from '../components/Layout.js';

const ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: '소유자',
  ADMIN: '관리자',
  MEMBER: '멤버',
};

const ROLE_ICON: Record<MemberRole, React.ReactNode> = {
  OWNER: <Crown className="w-3.5 h-3.5 text-amber-500" />,
  ADMIN: <Shield className="w-3.5 h-3.5 text-indigo-500" />,
  MEMBER: <User className="w-3.5 h-3.5 text-slate-400" />,
};

export default function GroupSettingsPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingVisibility, setSavingVisibility] = useState(false);

  const myMember = members.find((m) => m.userId === user?.id);
  const myRole = myMember?.role ?? null;
  const isOwner = myRole === 'OWNER';
  const isAdmin = myRole === 'ADMIN';

  async function load() {
    if (!groupId) return;
    setLoading(true);
    try {
      const [{ group: g }, { members: ms }] = await Promise.all([
        getGroup(groupId),
        listMembers(groupId),
      ]);
      setGroup(g);
      setMembers(ms);
    } catch {
      setError('그룹 정보를 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [groupId]);

  async function handleRenameGroup() {
    if (!groupId || !newName.trim()) return;
    setSavingName(true);
    setError('');
    try {
      await updateGroup(groupId, newName.trim());
      await load();
      setEditingName(false);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '그룹 이름 수정에 실패했습니다');
    } finally {
      setSavingName(false);
    }
  }

  async function handleDeleteGroup() {
    if (!groupId) return;
    setDeleting(true);
    setError('');
    try {
      await deleteGroup(groupId);
      navigate('/groups');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '그룹 삭제에 실패했습니다');
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  async function handleChangeRole(targetUserId: string, role: 'ADMIN' | 'MEMBER') {
    if (!groupId) return;
    setError('');
    try {
      await changeRole(groupId, targetUserId, role);
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '역할 변경에 실패했습니다');
    }
  }

  async function handleRemoveMember(targetUserId: string, targetName: string) {
    if (!groupId || !confirm(`${targetName}님을 그룹에서 내보내시겠습니까?`)) return;
    setError('');
    try {
      await removeMember(groupId, targetUserId);
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '멤버 퇴장에 실패했습니다');
    }
  }

  async function handleToggleVisibility(totalVisible: boolean) {
    if (!groupId) return;
    setSavingVisibility(true);
    setError('');
    try {
      await updateMemberSettings(groupId, totalVisible);
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '설정 변경에 실패했습니다');
    } finally {
      setSavingVisibility(false);
    }
  }

  async function handleLeave() {
    if (!groupId || !confirm('그룹을 탈퇴하시겠습니까?')) return;
    setError('');
    try {
      await leaveGroup(groupId);
      navigate('/groups');
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '그룹 탈퇴에 실패했습니다');
    }
  }

  function canKick(target: GroupMember): boolean {
    if (target.userId === user?.id) return false;
    if (target.role === 'OWNER') return false;
    if (isOwner) return true;
    if (isAdmin && target.role === 'MEMBER') return true;
    return false;
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">그룹 설정</h1>
          <p className="text-slate-500 text-sm mt-1">멤버 관리 및 그룹 설정</p>
        </div>

        {error && (
          <p className="text-sm text-rose-500 bg-rose-50 border border-rose-100 rounded-2xl px-5 py-3.5">
            {error}
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Group name section */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
              <h2 className="font-bold text-slate-800 mb-4">그룹 이름</h2>
              {editingName ? (
                <div className="flex gap-2">
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 text-sm"
                    placeholder="그룹 이름"
                    autoFocus
                  />
                  <button
                    onClick={handleRenameGroup}
                    disabled={savingName}
                    className="p-2.5 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingName(false)}
                    className="p-2.5 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 font-semibold">{group?.name}</span>
                  {isOwner && (
                    <button
                      onClick={() => {
                        setNewName(group?.name ?? '');
                        setEditingName(true);
                      }}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Members list */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
              <h2 className="font-bold text-slate-800 mb-4">멤버 목록</h2>
              <div className="space-y-2">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100"
                  >
                    <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-indigo-700">
                        {m.user.name.charAt(0)}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {m.user.name}
                        {m.userId === user?.id && (
                          <span className="ml-1.5 text-xs text-slate-400">(나)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400 truncate">{m.user.email}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isOwner && m.role !== 'OWNER' ? (
                        <select
                          value={m.role}
                          onChange={(e) =>
                            handleChangeRole(m.userId, e.target.value as 'ADMIN' | 'MEMBER')
                          }
                          className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                        >
                          <option value="ADMIN">관리자</option>
                          <option value="MEMBER">멤버</option>
                        </select>
                      ) : (
                        <span
                          className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                            m.role === 'OWNER'
                              ? 'bg-amber-50 text-amber-700'
                              : m.role === 'ADMIN'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {ROLE_ICON[m.role]}
                          {ROLE_LABELS[m.role]}
                        </span>
                      )}

                      {canKick(m) && (
                        <button
                          onClick={() => handleRemoveMember(m.userId, m.user.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                          title="강제 퇴장"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* COMPARE: Privacy settings */}
            {group?.type === 'COMPARE' && (() => {
              const myMemberData = members.find((m) => m.userId === user?.id);
              return (
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
                  <h2 className="font-bold text-slate-800 mb-1">공개 설정</h2>
                  <p className="text-sm text-slate-500 mb-4">월 총 지출을 다른 멤버에게 공개할지 선택합니다</p>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-700">월 총 지출 공개</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {myMemberData?.totalVisible
                          ? '현재 다른 멤버에게 공개됩니다'
                          : '현재 다른 멤버에게 비공개입니다'}
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleVisibility(!(myMemberData?.totalVisible ?? false))}
                      disabled={savingVisibility}
                      className={`relative w-12 h-6 rounded-full transition-colors disabled:opacity-50 ${
                        myMemberData?.totalVisible ? 'bg-indigo-500' : 'bg-slate-300'
                      }`}
                    >
                      <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                        myMemberData?.totalVisible ? 'translate-x-7' : 'translate-x-1'
                      }`} />
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Danger zone */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 space-y-3">
              <h2 className="font-bold text-slate-800">위험 구역</h2>

              {!isOwner && (
                <button
                  onClick={handleLeave}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-rose-200 text-rose-600 font-semibold text-sm hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  그룹 탈퇴
                </button>
              )}

              {isOwner && (
                <>
                  {showDeleteConfirm ? (
                    <div className="rounded-2xl border-2 border-rose-200 p-4 space-y-3">
                      <p className="text-sm text-rose-700 font-medium">
                        정말로 그룹을 삭제하시겠습니까? 모든 데이터가 영구 삭제됩니다.
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={handleDeleteGroup}
                          disabled={deleting}
                          className="flex-1 py-2.5 bg-rose-600 text-white font-semibold text-sm rounded-xl hover:bg-rose-700 transition-colors disabled:opacity-50"
                        >
                          {deleting ? '삭제 중...' : '삭제 확인'}
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(false)}
                          className="flex-1 py-2.5 bg-slate-100 text-slate-600 font-semibold text-sm rounded-xl hover:bg-slate-200 transition-colors"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-rose-200 text-rose-600 font-semibold text-sm hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      그룹 삭제
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
