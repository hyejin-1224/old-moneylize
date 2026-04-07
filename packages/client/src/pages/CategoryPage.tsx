import { useState, useEffect, FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  Category,
} from '../api/categoryApi.js';
import { useGroupRole } from '../hooks/useGroupRole.js';
import Layout from '../components/Layout.js';

export default function CategoryPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const myRole = useGroupRole(groupId);
  const canManage = myRole === 'OWNER' || myRole === 'ADMIN';

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [newIcon, setNewIcon] = useState('');
  const [creating, setCreating] = useState(false);

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');

  async function load() {
    if (!groupId) return;
    setLoading(true);
    try {
      const { categories: cats } = await listCategories(groupId);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [groupId]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError('');
    try {
      await createCategory(groupId!, {
        name: newName.trim(),
        type: newType,
        icon: newIcon.trim() || undefined,
      });
      setNewName('');
      setNewIcon('');
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '카테고리 생성에 실패했습니다');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!editId || !editName.trim()) return;
    setError('');
    try {
      await updateCategory(groupId!, editId, {
        name: editName.trim(),
        icon: editIcon.trim() || undefined,
      });
      setEditId(null);
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '수정에 실패했습니다');
    }
  }

  async function handleDelete(categoryId: string) {
    if (!confirm('카테고리를 삭제하시겠습니까?')) return;
    setError('');
    try {
      await deleteCategory(groupId!, categoryId);
      await load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: { message?: string } } } };
      setError(e.response?.data?.error?.message ?? '삭제에 실패했습니다');
    }
  }

  const defaultCats = categories.filter((c) => c.isDefault);
  const expenseCats = defaultCats.filter((c) => c.type === 'EXPENSE');
  const incomeCats = defaultCats.filter((c) => c.type === 'INCOME');
  const customCats = categories.filter((c) => !c.isDefault);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Page heading */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">카테고리 관리</h1>
          <p className="text-slate-500 text-sm mt-1">기본 카테고리 확인 및 커스텀 카테고리 관리</p>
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
            {/* Default categories */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-bold text-slate-800">기본 카테고리</h2>
                <span className="text-xs text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full font-medium">
                  수정/삭제 불가
                </span>
              </div>

              <div className="space-y-5">
                {[
                  { label: '지출', cats: expenseCats },
                  { label: '수입', cats: incomeCats },
                ].map(({ label, cats }) => (
                  <div key={label}>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                      {label}
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {cats.map((cat) => (
                        <div
                          key={cat.id}
                          className="flex flex-col items-center py-3 px-1 rounded-2xl bg-slate-50 border border-slate-100"
                        >
                          <span className="text-2xl mb-1">{cat.icon ?? '📁'}</span>
                          <span className="text-[11px] font-medium text-slate-600 text-center leading-tight">
                            {cat.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom categories */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
              <h2 className="font-bold text-slate-800 mb-5">커스텀 카테고리</h2>

              {customCats.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">
                  아직 커스텀 카테고리가 없습니다
                </p>
              ) : (
                <div className="space-y-2 mb-4">
                  {customCats.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-100"
                    >
                      {editId === cat.id ? (
                        <form
                          onSubmit={handleUpdate}
                          className="flex-1 flex items-center gap-2"
                        >
                          <input
                            value={editIcon}
                            onChange={(e) => setEditIcon(e.target.value)}
                            placeholder="🏷️"
                            maxLength={4}
                            className="w-12 px-2 py-1.5 rounded-xl border border-slate-200 text-center text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                          />
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            required
                            placeholder="카테고리명"
                            className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                          />
                          <button
                            type="submit"
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditId(null)}
                            className="p-1.5 text-slate-400 hover:bg-slate-200 rounded-lg transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <span className="text-xl">{cat.icon ?? '📁'}</span>
                          <span className="flex-1 text-sm font-medium text-slate-700">
                            {cat.name}
                          </span>
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                              cat.type === 'EXPENSE'
                                ? 'text-rose-600 bg-rose-50'
                                : 'text-green-600 bg-green-50'
                            }`}
                          >
                            {cat.type === 'EXPENSE' ? '지출' : '수입'}
                          </span>
                          {canManage && (
                            <>
                              <button
                                onClick={() => {
                                  setEditId(cat.id);
                                  setEditName(cat.name);
                                  setEditIcon(cat.icon ?? '');
                                }}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(cat.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add new category (OWNER/ADMIN only) */}
            {canManage && <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
              <h2 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                새 카테고리 추가
              </h2>
              <form onSubmit={handleCreate} className="space-y-4">
                {/* Type selector */}
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    타입
                  </p>
                  <div className="flex gap-3">
                    {(['EXPENSE', 'INCOME'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewType(t)}
                        className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-colors ${
                          newType === t
                            ? t === 'EXPENSE'
                              ? 'border-rose-500 text-rose-600 bg-rose-50'
                              : 'border-green-500 text-green-600 bg-green-50'
                            : 'border-slate-200 text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        {t === 'EXPENSE' ? '지출' : '수입'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Icon + Name */}
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    아이콘 및 이름
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={newIcon}
                      onChange={(e) => setNewIcon(e.target.value)}
                      placeholder="🏷️"
                      maxLength={4}
                      className="w-14 px-2 py-3 rounded-xl border border-slate-200 text-center text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    />
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                      placeholder="카테고리 이름"
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-800 placeholder:text-slate-300 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="w-full py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100 disabled:opacity-60"
                >
                  {creating ? '추가 중...' : '카테고리 추가'}
                </button>
              </form>
            </div>}
          </>
        )}
      </div>
    </Layout>
  );
}
