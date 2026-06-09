import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../hooks/useConfirm';
import { authApi, activityApi } from '../services/api';

const ROLE_LABELS = {
  officer: 'مفوض قضائي',
  assistant: 'مساعد',
  accountant: 'محاسب',
};

const ROLE_OPTIONS = [
  { value: 'officer', label: 'مفوض قضائي' },
  { value: 'assistant', label: 'مساعد' },
  { value: 'accountant', label: 'محاسب' },
];

const ROLE_COLORS = {
  officer: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20',
  assistant: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
  accountant: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20',
};

// ─── Sample data fallback ───────────────────────────────

const sampleUsers = [
  { id: '1', full_name: 'أحمد الكبير', email: 'ahmed@huissier.ma', role: 'officer', phone: '+212612345678', badge_number: 'BH-2025-001', is_active: true, created_at: '2025-01-15T08:00:00Z', last_login_at: '2025-06-08T09:00:00Z' },
  { id: '2', full_name: 'كريم الفاسي', email: 'karim@huissier.ma', role: 'assistant', phone: '+212612345679', badge_number: null, is_active: true, created_at: '2025-02-01T10:00:00Z', last_login_at: '2025-06-07T14:00:00Z' },
  { id: '3', full_name: 'نادية البيضاء', email: 'nadia@huissier.ma', role: 'accountant', phone: '+212612345680', badge_number: null, is_active: true, created_at: '2025-03-10T09:00:00Z', last_login_at: '2025-06-06T11:00:00Z' },
  { id: '4', full_name: 'محمد السالمي', email: 'mohamed@huissier.ma', role: 'assistant', phone: '+212612345681', badge_number: null, is_active: false, created_at: '2025-04-20T12:00:00Z', last_login_at: null },
];

const INITIAL_FORM = {
  full_name: '',
  email: '',
  password: '',
  role: 'assistant',
  phone: '',
  badge_number: '',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('ar-MA', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export default function Users() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const confirm = useConfirm();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_FORM);
  const [createErrors, setCreateErrors] = useState({});
  const [creating, setCreating] = useState(false);

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [editing, setEditing] = useState(false);

  // Activity tab
  const [activeTab, setActiveTab] = useState('users');
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState(null);
  const [activitySummary, setActivitySummary] = useState(null);
  const [activitySearch, setActivitySearch] = useState('');
  const [activityUserFilter, setActivityUserFilter] = useState('');
  const [activityActionFilter, setActivityActionFilter] = useState('');

  // User activity modal
  const [userActivityModal, setUserActivityModal] = useState({ open: false, user: null, logs: [] });
  const [userActivityLoading, setUserActivityLoading] = useState(false);

  // ── Sample activity data ────────────────────────────

  const sampleActivities = [
    { id: 'a1', action: 'login', entity_type: 'auth', description: 'تسجيل دخول: أحمد الكبير', created_at: '2025-06-08T09:30:00Z', user_full_name: 'أحمد الكبير', user_email: 'ahmed@huissier.ma', user_id: '1' },
    { id: 'a2', action: 'create_file', entity_type: 'file', description: 'إنشاء ملف جديد: 2025/128 - حسن الفاسي ضد كريمة وجدة', created_at: '2025-06-08T09:15:00Z', user_full_name: 'أحمد الكبير', user_email: 'ahmed@huissier.ma', user_id: '1' },
    { id: 'a3', action: 'sign_report', entity_type: 'report', description: 'توقيع تقرير: محضر تبليغ للملف 2025/123', created_at: '2025-06-08T08:45:00Z', user_full_name: 'أحمد الكبير', user_email: 'ahmed@huissier.ma', user_id: '1' },
    { id: 'a4', action: 'create_report', entity_type: 'report', description: 'إنشاء تقرير: إشعار للملف 2025/124', created_at: '2025-06-07T14:30:00Z', user_full_name: 'كريم الفاسي', user_email: 'karim@huissier.ma', user_id: '2' },
    { id: 'a5', action: 'create_accounting', entity_type: 'accounting', description: 'إضافة قيد محاسبي: رسوم - INV-2025-00008 (2,500.00 DH)', created_at: '2025-06-07T11:20:00Z', user_full_name: 'نادية البيضاء', user_email: 'nadia@huissier.ma', user_id: '3' },
    { id: 'a6', action: 'login', entity_type: 'auth', description: 'تسجيل دخول: كريم الفاسي', created_at: '2025-06-07T10:00:00Z', user_full_name: 'كريم الفاسي', user_email: 'karim@huissier.ma', user_id: '2' },
    { id: 'a7', action: 'update_file', entity_type: 'file', description: 'تحديث الملف: 2025/124', created_at: '2025-06-06T16:00:00Z', user_full_name: 'أحمد الكبير', user_email: 'ahmed@huissier.ma', user_id: '1' },
    { id: 'a8', action: 'create_user', entity_type: 'user', description: 'إنشاء مستخدم جديد: محمد السالمي (مساعد)', created_at: '2025-06-05T09:00:00Z', user_full_name: 'أحمد الكبير', user_email: 'ahmed@huissier.ma', user_id: '1' },
    { id: 'a9', action: 'cancel_accounting', entity_type: 'accounting', description: 'إلغاء قيد محاسبي: INV-2025-00005 (استرداد)', created_at: '2025-06-04T15:00:00Z', user_full_name: 'نادية البيضاء', user_email: 'nadia@huissier.ma', user_id: '3' },
    { id: 'a10', action: 'login', entity_type: 'auth', description: 'تسجيل دخول: نادية البيضاء', created_at: '2025-06-04T08:30:00Z', user_full_name: 'نادية البيضاء', user_email: 'nadia@huissier.ma', user_id: '3' },
  ];

  const actionLabels = {
    login: 'تسجيل دخول', create_user: 'إنشاء مستخدم', update_user: 'تحديث مستخدم', toggle_user: 'تنشيط/إلغاء',
    create_file: 'إنشاء ملف', update_file: 'تحديث ملف', delete_file: 'حذف ملف',
    create_report: 'إنشاء تقرير', sign_report: 'توقيع تقرير', delete_report: 'حذف تقرير',
    create_accounting: 'إضافة قيد', update_accounting: 'تحديث قيد', cancel_accounting: 'إلغاء قيد',
  };

  const actionColors = {
    login: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
    create_user: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20',
    update_user: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20',
    toggle_user: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20',
    create_file: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20',
    update_file: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20',
    delete_file: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
    create_report: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
    sign_report: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20',
    delete_report: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
    create_accounting: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20',
    update_accounting: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20',
    cancel_accounting: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20',
  };

  // ── Fetch Activity ──────────────────────────────────

  const fetchActivity = useCallback(async () => {
    setActivityLoading(true);
    setActivityError(null);
    try {
      const params = { limit: 50 };
      if (activitySearch) params.search = activitySearch;
      if (activityUserFilter) params.user_id = activityUserFilter;
      if (activityActionFilter) params.action = activityActionFilter;

      const [logsRes, summaryRes] = await Promise.all([
        activityApi.list(params),
        activityApi.summary(),
      ]);
      setActivities(logsRes.data);
      setActivitySummary(summaryRes.data);
    } catch (err) {
      setActivityError(err.message);
      let filtered = [...sampleActivities];
      if (activityUserFilter) filtered = filtered.filter(a => a.user_id === activityUserFilter);
      if (activityActionFilter) filtered = filtered.filter(a => a.action === activityActionFilter);
      if (activitySearch) filtered = filtered.filter(a => a.description.includes(activitySearch));
      setActivities(filtered);
    } finally {
      setActivityLoading(false);
    }
  }, [activitySearch, activityUserFilter, activityActionFilter]);

  // ── Fetch User Activity (for modal) ─────────────────

  const openUserActivity = async (targetUser) => {
    setUserActivityModal({ open: true, user: targetUser, logs: [] });
    setUserActivityLoading(true);
    try {
      const res = await activityApi.list({ user_id: targetUser.id, limit: 20 });
      setUserActivityModal(prev => ({ ...prev, logs: res.data }));
    } catch (err) {
      const userLogs = sampleActivities.filter(a => a.user_id === targetUser.id);
      setUserActivityModal(prev => ({ ...prev, logs: userLogs }));
    } finally {
      setUserActivityLoading(false);
    }
  };

  // ── Fetch Users ─────────────────────────────────────

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (roleFilter) params.role = roleFilter;

      const res = await authApi.listUsers(params);
      setUsers(res.data);
    } catch (err) {
      setError(err.message);
      // Fallback to sample data with client-side filtering
      let filtered = [...sampleUsers];
      if (roleFilter) filtered = filtered.filter(u => u.role === roleFilter);
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filtered = filtered.filter(u =>
          u.full_name.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term) ||
          (u.phone && u.phone.includes(term))
        );
      }
      setUsers(filtered);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, roleFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // Auto-refetch activity when filters change or tab activates
  useEffect(() => {
    if (activeTab === 'activity') fetchActivity();
  }, [fetchActivity, activeTab]);

  // ── Create User ─────────────────────────────────────

  const openCreateModal = () => {
    setCreateForm(INITIAL_FORM);
    setCreateErrors({});
    setCreateOpen(true);
  };

  const updateCreateForm = (field, value) => {
    setCreateForm(prev => ({ ...prev, [field]: value }));
    if (createErrors[field]) setCreateErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const validateCreateForm = () => {
    const errs = {};
    if (!createForm.full_name.trim()) errs.full_name = 'الاسم الكامل مطلوب';
    if (!createForm.email.trim()) errs.email = 'البريد الإلكتروني مطلوب';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email)) errs.email = 'البريد الإلكتروني غير صالح';
    if (!createForm.password) errs.password = 'كلمة المرور مطلوبة';
    else if (createForm.password.length < 8) errs.password = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';
    if (!createForm.role) errs.role = 'الدور مطلوب';
    setCreateErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!validateCreateForm()) return;

    setCreating(true);
    try {
      await authApi.register(createForm);
      setCreateOpen(false);
      showToast('تم إنشاء المستخدم بنجاح', 'success');
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  // ── Edit User ───────────────────────────────────────

  const openEditModal = (target) => {
    setEditTarget(target);
    setEditForm({
      full_name: target.full_name || '',
      email: target.email || '',
      role: target.role || 'assistant',
      phone: target.phone || '',
      badge_number: target.badge_number || '',
    });
    setEditErrors({});
    setEditOpen(true);
  };

  const updateEditForm = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
    if (editErrors[field]) setEditErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const validateEditForm = () => {
    const errs = {};
    if (!editForm.full_name.trim()) errs.full_name = 'الاسم الكامل مطلوب';
    if (!editForm.email.trim()) errs.email = 'البريد الإلكتروني مطلوب';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) errs.email = 'البريد الإلكتروني غير صالح';
    if (!editForm.role) errs.role = 'الدور مطلوب';
    setEditErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!validateEditForm()) return;

    setEditing(true);
    try {
      await authApi.updateUser(editTarget.id, editForm);
      setEditOpen(false);
      showToast('تم تحديث المستخدم بنجاح', 'success');
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setEditing(false);
    }
  };

  // ── Toggle User Status ──────────────────────────────

  const handleToggleStatus = async (target) => {
    const action = target.is_active ? 'إلغاء تنشيط' : 'إعادة تنشيط';
    const confirmed = await confirm(`هل أنت متأكد من ${action} المستخدم "${target.full_name}"؟`, {
      title: `${action} المستخدم`,
      confirmText: action,
      variant: target.is_active ? 'danger' : 'primary',
    });
    if (!confirmed) return;

    try {
      await authApi.toggleUserStatus(target.id);
      showToast(
        target.is_active
          ? `تم إلغاء تنشيط المستخدم "${target.full_name}"`
          : `تم إعادة تنشيط المستخدم "${target.full_name}"`,
        'success'
      );
      fetchUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // ── Render ──────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            إدارة المستخدمين
          </h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            إنشاء وتعديل وإدارة حسابات المستخدمين
          </p>
        </div>
        <button onClick={openCreateModal} className="btn-primary">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          مستخدم جديد
        </button>
      </div>

      {/* Tab bar */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <div className="flex gap-0 -mb-px">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'users'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            المستخدمون
          </button>
          <button
            onClick={() => { setActiveTab('activity'); fetchActivity(); }}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'activity'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            سجل النشاطات
            {activitySummary && (
              <span className="mr-2 px-2 py-0.5 text-xs rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400">
                {activitySummary.total}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Users Tab ────────────────────────────────── */}
      {activeTab === 'users' && (
        <>
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">المجموع</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">{users.length}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">نشط</p>
              <p className="text-xl font-bold text-green-600 dark:text-green-400">{users.filter(u => u.is_active).length}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">غير نشط</p>
              <p className="text-xl font-bold text-red-600 dark:text-red-400">{users.filter(u => !u.is_active).length}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">مفوضون</p>
              <p className="text-xl font-bold text-violet-600 dark:text-violet-400">{users.filter(u => u.role === 'officer').length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              placeholder="بحث بالاسم أو البريد الإلكتروني أو الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pr-10"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="input-field sm:w-44"
          >
            <option value="">جميع الأدوار</option>
            {ROLE_OPTIONS.map(r => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
            <svg className="w-12 h-12 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <p>{error}</p>
            <p className="text-xs mt-1">استخدام البيانات التجريبية</p>
            <button onClick={fetchUsers} className="btn-ghost mt-2">إعادة المحاولة</button>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
            <svg className="w-12 h-12 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p>لا يوجد مستخدمون</p>
            <button onClick={openCreateModal} className="btn-primary mt-3">إنشاء مستخدم جديد</button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الاسم</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">البريد الإلكتروني</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الدور</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الهاتف</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الحالة</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">تاريخ الإنشاء</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center shrink-0">
                            <span className="text-primary-700 dark:text-primary-300 font-bold text-sm">
                              {u.full_name?.charAt(0) || '?'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {u.full_name}
                            </p>
                            {u.badge_number && (
                              <p className="text-[10px] text-slate-400">{u.badge_number}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400" dir="ltr">
                        {u.email}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded ${ROLE_COLORS[u.role] || ''}`}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400" dir="ltr">
                        {u.phone || '—'}
                      </td>
                      <td className="px-4 py-3">
                        {u.is_active ? (
                          <span className="badge-success text-xs">نشط</span>
                        ) : (
                          <span className="badge-danger text-xs">غير نشط</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {formatDate(u.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEditModal(u)}
                            className="btn-ghost p-1.5"
                            title="تعديل"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                            </svg>
                          </button>
                            <button
                              onClick={() => openUserActivity(u)}
                              className="btn-ghost p-1.5 text-primary-500 hover:text-primary-600"
                              title="عرض النشاطات"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </button>
                            {u.id !== currentUser?.id && (
                            <button
                              onClick={() => handleToggleStatus(u)}
                              className={`btn-ghost p-1.5 ${u.is_active ? 'text-red-500 hover:text-red-600' : 'text-green-500 hover:text-green-600'}`}
                              title={u.is_active ? 'إلغاء تنشيط' : 'إعادة تنشيط'}
                            >
                              {u.is_active ? (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                </svg>
                              ) : (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
              {users.map((u) => (
                <div key={u.id} className="p-4 space-y-3 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center shrink-0">
                        <span className="text-primary-700 dark:text-primary-300 font-bold text-sm">
                          {u.full_name?.charAt(0) || '?'}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{u.full_name}</p>
                        <p className="text-xs text-slate-400" dir="ltr">{u.email}</p>
                      </div>
                    </div>
                    {u.is_active ? (
                      <span className="badge-success text-xs">نشط</span>
                    ) : (
                      <span className="badge-danger text-xs">غير نشط</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded ${ROLE_COLORS[u.role] || ''}`}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                    <div className="flex gap-2">
                      <button onClick={() => openUserActivity(u)} className="text-xs text-primary-500 font-medium">النشاطات</button>
                      <button onClick={() => openEditModal(u)} className="text-xs text-primary-500 font-medium">تعديل</button>
                      {u.id !== currentUser?.id && (
                        <button
                          onClick={() => handleToggleStatus(u)}
                          className={`text-xs font-medium ${u.is_active ? 'text-red-500' : 'text-green-500'}`}
                        >
                          {u.is_active ? 'إلغاء تنشيط' : 'تنشيط'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{ROLE_LABELS[u.role]} | {u.phone || '—'}</span>
                    <span>{formatDate(u.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── Create User Modal ────────────────────────── */}
      {createOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setCreateOpen(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">مستخدم جديد</h2>
              <button onClick={() => setCreateOpen(false)} className="btn-ghost p-1.5 rounded-lg" aria-label="إغلاق">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  الاسم الكامل <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={createForm.full_name}
                  onChange={(e) => updateCreateForm('full_name', e.target.value)}
                  className={`input-field ${createErrors.full_name ? 'border-red-500' : ''}`}
                  placeholder="الاسم الكامل"
                />
                {createErrors.full_name && <p className="mt-1 text-xs text-red-500">{createErrors.full_name}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  البريد الإلكتروني <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={createForm.email}
                  onChange={(e) => updateCreateForm('email', e.target.value)}
                  className={`input-field ${createErrors.email ? 'border-red-500' : ''}`}
                  placeholder="email@example.com"
                  dir="ltr"
                />
                {createErrors.email && <p className="mt-1 text-xs text-red-500">{createErrors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  كلمة المرور <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  value={createForm.password}
                  onChange={(e) => updateCreateForm('password', e.target.value)}
                  className={`input-field ${createErrors.password ? 'border-red-500' : ''}`}
                  placeholder="••••••••"
                  dir="ltr"
                  autoComplete="new-password"
                />
                {createErrors.password && <p className="mt-1 text-xs text-red-500">{createErrors.password}</p>}
                <p className="mt-0.5 text-[10px] text-slate-400">يجب أن تكون 8 أحرف على الأقل</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  الدور <span className="text-red-500">*</span>
                </label>
                <select
                  value={createForm.role}
                  onChange={(e) => updateCreateForm('role', e.target.value)}
                  className={`input-field ${createErrors.role ? 'border-red-500' : ''}`}
                >
                  {ROLE_OPTIONS.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                {createErrors.role && <p className="mt-1 text-xs text-red-500">{createErrors.role}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={(e) => updateCreateForm('phone', e.target.value)}
                    className="input-field"
                    placeholder="+212XXXXXXXXX"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">الشارة المهنية</label>
                  <input
                    type="text"
                    value={createForm.badge_number}
                    onChange={(e) => updateCreateForm('badge_number', e.target.value)}
                    className="input-field"
                    placeholder="BH-2025-XXX"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">إلغاء</button>
                <button type="submit" disabled={creating} className="btn-primary min-w-[140px]">
                  {creating ? (
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      جاري الإنشاء...
                    </span>
                  ) : 'إنشاء المستخدم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

        </>
      )}

      {/* ── Activity Tab ────────────────────────────── */}
      {activeTab === 'activity' && (
        <div className="space-y-6">
          {/* Summary */}
          {activitySummary && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="card">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">إجمالي النشاطات</p>
                    <p className="text-xl font-bold text-slate-900 dark:text-white">{activitySummary.total}</p>
                  </div>
                </div>
              </div>
              <div className="card">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">أكثر مستخدم نشاطاً</p>
                    <p className="text-xl font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                      {activitySummary.top_users?.[0]?.full_name || '—'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="card sm:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {activitySummary.by_action?.slice(0, 5).map(a => (
                    <span key={a.action} className={`text-xs font-medium px-2 py-1 rounded ${actionColors[a.action] || 'bg-slate-100 dark:bg-slate-800 text-slate-600'}`}>
                      {actionLabels[a.action] || a.action}: {a.count}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="card">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
                <input
                  type="text"
                  placeholder="بحث في النشاطات..."
                  value={activitySearch}
                  onChange={(e) => setActivitySearch(e.target.value)}
                  className="input-field pr-10"
                />
              </div>
              <select
                value={activityUserFilter}
                onChange={(e) => setActivityUserFilter(e.target.value)}
                className="input-field sm:w-44"
              >
                <option value="">جميع المستخدمين</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.full_name}</option>
                ))}
              </select>
              <select
                value={activityActionFilter}
                onChange={(e) => setActivityActionFilter(e.target.value)}
                className="input-field sm:w-44"
              >
                <option value="">جميع الإجراءات</option>
                {Object.entries(actionLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Activity List */}
          <div className="card p-0 overflow-hidden">
            {activityLoading ? (
              <div className="flex items-center justify-center h-48">
                <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : activityError && activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
                <p>{activityError}</p>
                <button onClick={fetchActivity} className="btn-ghost mt-2">إعادة المحاولة</button>
              </div>
            ) : activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
                <svg className="w-12 h-12 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p>لا توجد نشاطات مسجلة</p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="overflow-x-auto hidden md:block">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                        <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">المستخدم</th>
                        <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الإجراء</th>
                        <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الوصف</th>
                        <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">التاريخ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                      {activities.map((a) => (
                        <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                                <span className="text-primary-700 dark:text-primary-300 font-bold text-[10px]">
                                  {a.user_full_name?.charAt(0) || '?'}
                                </span>
                              </div>
                              <span className="text-sm text-slate-900 dark:text-white">{a.user_full_name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-medium px-2 py-1 rounded ${actionColors[a.action] || ''}`}>
                              {actionLabels[a.action] || a.action}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 max-w-xs truncate">
                            {a.description}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-500">
                            {new Date(a.created_at).toLocaleDateString('ar-MA', {
                              year: 'numeric', month: 'short', day: 'numeric',
                              hour: '2-digit', minute: '2-digit',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
                  {activities.map((a) => (
                    <div key={a.id} className="p-4 space-y-2 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                            <span className="text-primary-700 dark:text-primary-300 font-bold text-[10px]">
                              {a.user_full_name?.charAt(0) || '?'}
                            </span>
                          </div>
                          <span className="text-sm font-medium text-slate-900 dark:text-white">{a.user_full_name}</span>
                        </div>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${actionColors[a.action] || ''}`}>
                          {actionLabels[a.action] || a.action}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{a.description}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(a.created_at).toLocaleDateString('ar-MA', {
                          year: 'numeric', month: 'short', day: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Edit User Modal ──────────────────────────── */}
      {editOpen && editTarget && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setEditOpen(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">تعديل المستخدم</h2>
              <button onClick={() => setEditOpen(false)} className="btn-ghost p-1.5 rounded-lg" aria-label="إغلاق">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Edit header card */}
            <div className="px-6 pt-6 pb-2">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center shrink-0">
                  <span className="text-primary-700 dark:text-primary-300 font-bold text-sm">
                    {editTarget.full_name?.charAt(0) || '?'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{editTarget.full_name}</p>
                  <p className="text-xs text-slate-400" dir="ltr">{editTarget.email}</p>
                </div>
                <span className={`mr-auto text-xs font-medium px-2 py-1 rounded ${ROLE_COLORS[editTarget.role] || ''}`}>
                  {ROLE_LABELS[editTarget.role] || editTarget.role}
                </span>
              </div>
            </div>

            <form onSubmit={handleEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  الاسم الكامل <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editForm.full_name}
                  onChange={(e) => updateEditForm('full_name', e.target.value)}
                  className={`input-field ${editErrors.full_name ? 'border-red-500' : ''}`}
                  placeholder="الاسم الكامل"
                />
                {editErrors.full_name && <p className="mt-1 text-xs text-red-500">{editErrors.full_name}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  البريد الإلكتروني <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => updateEditForm('email', e.target.value)}
                  className={`input-field ${editErrors.email ? 'border-red-500' : ''}`}
                  placeholder="email@example.com"
                  dir="ltr"
                />
                {editErrors.email && <p className="mt-1 text-xs text-red-500">{editErrors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  الدور <span className="text-red-500">*</span>
                </label>
                <select
                  value={editForm.role}
                  onChange={(e) => updateEditForm('role', e.target.value)}
                  className={`input-field ${editErrors.role ? 'border-red-500' : ''}`}
                >
                  {ROLE_OPTIONS.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
                {editErrors.role && <p className="mt-1 text-xs text-red-500">{editErrors.role}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => updateEditForm('phone', e.target.value)}
                    className="input-field"
                    placeholder="+212XXXXXXXXX"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">الشارة المهنية</label>
                  <input
                    type="text"
                    value={editForm.badge_number}
                    onChange={(e) => updateEditForm('badge_number', e.target.value)}
                    className="input-field"
                    placeholder="BH-2025-XXX"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <button type="button" onClick={() => setEditOpen(false)} className="btn-secondary">إلغاء</button>
                <button type="submit" disabled={editing} className="btn-primary min-w-[140px]">
                  {editing ? (
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      جاري الحفظ...
                    </span>
                  ) : 'حفظ التغييرات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── User Activity Modal ─────────────────────── */}
      {userActivityModal.open && userActivityModal.user && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setUserActivityModal({ open: false, user: null, logs: [] })} />
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                  <span className="text-primary-700 dark:text-primary-300 font-bold text-sm">
                    {userActivityModal.user.full_name?.charAt(0) || '?'}
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    نشاطات {userActivityModal.user.full_name}
                  </h2>
                  <p className="text-xs text-slate-400" dir="ltr">{userActivityModal.user.email}</p>
                </div>
              </div>
              <button onClick={() => setUserActivityModal({ open: false, user: null, logs: [] })} className="btn-ghost p-1.5 rounded-lg" aria-label="إغلاق">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {userActivityLoading ? (
                <div className="flex items-center justify-center h-32">
                  <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : userActivityModal.logs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-slate-500 dark:text-slate-400">
                  <svg className="w-10 h-10 mb-2" fill="none" viewBox="0 0 24 24" strokeWidth="1" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm">لا توجد نشاطات لهذا المستخدم</p>
                </div>
              ) : (
                <div className="space-y-0 relative">
                  {/* Timeline line */}
                  <div className="absolute right-[17px] top-0 bottom-0 w-0.5 bg-slate-200 dark:bg-slate-700" />
                  {userActivityModal.logs.map((a, idx) => (
                    <div key={a.id} className="flex gap-4 pb-6 relative">
                      {/* Timeline dot */}
                      <div className="mt-1.5 shrink-0">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center relative z-10 ${
                          a.action.startsWith('create') ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' :
                          a.action.startsWith('delete') || a.action.startsWith('cancel') ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' :
                          a.action === 'sign_report' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' :
                          'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                        }`}>
                          {a.action === 'login' ? (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                            </svg>
                          ) : a.action.startsWith('create') ? (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          ) : a.action === 'sign_report' ? (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
                            </svg>
                          )}
                        </div>
                      </div>
                      {/* Content */}
                      <div className="flex-1 min-w-0 pt-1">
                        <p className="text-sm text-slate-700 dark:text-slate-300">{a.description}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {new Date(a.created_at).toLocaleDateString('ar-MA', {
                            year: 'numeric', month: 'short', day: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex justify-end shrink-0">
              <button onClick={() => setUserActivityModal({ open: false, user: null, logs: [] })} className="btn-secondary">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
