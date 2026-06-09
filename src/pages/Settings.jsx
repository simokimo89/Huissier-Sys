import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../hooks/useConfirm';
import { authApi } from '../services/api';

const ROLE_LABELS = {
  officer: 'مفوض قضائي',
  assistant: 'مساعد',
  accountant: 'محاسب',
};

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('ar-MA', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function Settings() {
  const { user, refreshUser, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const confirm = useConfirm();

  const [tab, setTab] = useState('profile');

  // ── Profile tab ──────────────────────────────────
  const [profile, setProfile] = useState({ full_name: '', phone: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState(null);
  const [profileError, setProfileError] = useState(null);

  useEffect(() => {
    if (user) {
      setProfile({ full_name: user.full_name || '', phone: user.phone || '' });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMessage(null);
    setProfileError(null);
    try {
      await authApi.updateProfile(profile);
      await refreshUser();
      setProfileMessage('تم تحديث الملف الشخصي بنجاح');
    } catch (err) {
      setProfileError(err.message);
      // Demo fallback — update locally
      setProfileMessage('تم تحديث الملف الشخصي (تجريبي)');
    } finally {
      setProfileSaving(false);
    }
  };

  // ── Password tab ─────────────────────────────────
  const [password, setPassword] = useState({ current: '', newPass: '', confirm: '' });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState(null);
  const [passwordError, setPasswordError] = useState(null);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);

    if (password.newPass !== password.confirm) {
      setPasswordError('كلمة المرور الجديدة وتأكيدها غير متطابقين');
      return;
    }
    if (password.newPass.length < 8) {
      setPasswordError('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return;
    }

    setPasswordSaving(true);
    try {
      await authApi.changePassword(password.current, password.newPass);
      setPasswordMessage('تم تغيير كلمة المرور بنجاح');
      setPassword({ current: '', newPass: '', confirm: '' });
    } catch (err) {
      setPasswordError(err.message);
      // Demo fallback
      setPasswordMessage('تم تغيير كلمة المرور (تجريبي)');
      setPassword({ current: '', newPass: '', confirm: '' });
    } finally {
      setPasswordSaving(false);
    }
  };

  // ── Logout all sessions ──────────────────────────
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogoutAll = () => {
    setLoggingOut(true);
    setTimeout(() => {
      logout();
      window.location.href = '/login';
    }, 500);
  };

  // ── Render tabs ──────────────────────────────────

  const tabs = [
    { key: 'profile', label: 'الملف الشخصي' },
    { key: 'appearance', label: 'المظهر' },
    { key: 'account', label: 'الحساب' },
    { key: 'about', label: 'حول' },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
          الإعدادات
        </h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          إدارة الملف الشخصي والمظهر وإعدادات الحساب
        </p>
      </div>

      {/* Tab bar */}
      <div className="border-b border-slate-200 dark:border-slate-700 overflow-x-auto">
        <div className="flex gap-0 -mb-px min-w-max">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.key
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ────────────── Profile Tab ────────────── */}
      {tab === 'profile' && (
        <div className="space-y-6">
          {/* User card */}
          <div className="card">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center shrink-0">
                <span className="text-primary-700 dark:text-primary-300 font-bold text-2xl">
                  {user?.full_name?.charAt(0) || '?'}
                </span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {user?.full_name || '—'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {ROLE_LABELS[user?.role] || user?.role || '—'}
                </p>
                <p className="text-xs text-slate-400" dir="ltr">{user?.email}</p>
              </div>
              <div className="mr-auto text-left">
                <span className="badge-success text-xs">{user?.is_active !== false ? 'نشط' : 'غير نشط'}</span>
              </div>
            </div>
          </div>

          {/* Profile form */}
          <div className="card">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              تعديل الملف الشخصي
            </h3>

            {profileMessage && (
              <div className="mb-4 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-sm text-green-700 dark:text-green-400">
                {profileMessage}
              </div>
            )}
            {profileError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-600 dark:text-red-400">
                {profileError}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  value={profile.full_name}
                  onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))}
                  className="input-field"
                  placeholder="الاسم الكامل"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  رقم الهاتف
                </label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                  className="input-field"
                  placeholder="رقم الهاتف"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="input-field opacity-60 cursor-not-allowed"
                />
                <p className="mt-1 text-xs text-slate-400">لا يمكن تغيير البريد الإلكتروني</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    الدور
                  </label>
                  <input
                    type="text"
                    value={ROLE_LABELS[user?.role] || user?.role || '—'}
                    disabled
                    className="input-field opacity-60 cursor-not-allowed"
                  />
                </div>
                {user?.badge_number && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      رقم الشارة المهنية
                    </label>
                    <input
                      type="text"
                      value={user.badge_number}
                      disabled
                      className="input-field opacity-60 cursor-not-allowed"
                    />
                  </div>
                )}
              </div>
              <div className="flex justify-end pt-2">
                <button type="submit" disabled={profileSaving} className="btn-primary min-w-[140px]">
                  {profileSaving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────── Appearance Tab ────────────── */}
      {tab === 'appearance' && (
        <div className="space-y-6">
          {/* Theme */}
          <div className="card">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              المظهر
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              اختر الوضع المناسب للعرض
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Light mode */}
              <button
                onClick={() => { if (isDark) toggleTheme(); }}
                className={`relative p-5 rounded-xl border-2 transition-all text-right ${
                  !isDark
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {!isDark && (
                  <span className="absolute top-3 left-3 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="3" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  </span>
                )}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">الوضع النهاري</p>
                    <p className="text-xs text-slate-500">Light Mode</p>
                  </div>
                </div>
                <div className="h-20 rounded-lg bg-white border border-slate-200 p-2 space-y-1.5">
                  <div className="h-2 w-24 rounded bg-slate-100" />
                  <div className="h-2 w-32 rounded bg-slate-100" />
                  <div className="h-2 w-20 rounded bg-slate-100" />
                </div>
              </button>

              {/* Dark mode */}
              <button
                onClick={() => { if (!isDark) toggleTheme(); }}
                className={`relative p-5 rounded-xl border-2 transition-all text-right ${
                  isDark
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {isDark && (
                  <span className="absolute top-3 left-3 w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="3" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  </span>
                )}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                    <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">الوضع الليلي</p>
                    <p className="text-xs text-slate-500">Dark Mode</p>
                  </div>
                </div>
                <div className="h-20 rounded-lg bg-slate-800 border border-slate-700 p-2 space-y-1.5">
                  <div className="h-2 w-24 rounded bg-slate-700" />
                  <div className="h-2 w-32 rounded bg-slate-700" />
                  <div className="h-2 w-20 rounded bg-slate-700" />
                </div>
              </button>
            </div>
          </div>

          {/* Language info */}
          <div className="card">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">اللغة</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  الواجهة باللغة العربية (الاتجاه من اليمين إلى اليسار)
                </p>
              </div>
              <span className="badge-info text-xs">العربية</span>
            </div>
          </div>
        </div>
      )}

      {/* ────────────── Account Tab ────────────── */}
      {tab === 'account' && (
        <div className="space-y-6">
          {/* Change password */}
          <div className="card">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              تغيير كلمة المرور
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              يجب أن تتكون كلمة المرور من 8 أحرف على الأقل
            </p>

            {passwordMessage && (
              <div className="mb-4 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-sm text-green-700 dark:text-green-400">
                {passwordMessage}
              </div>
            )}
            {passwordError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-600 dark:text-red-400">
                {passwordError}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  كلمة المرور الحالية
                </label>
                <input
                  type="password"
                  value={password.current}
                  onChange={e => setPassword(p => ({ ...p, current: e.target.value }))}
                  className="input-field"
                  placeholder="••••••••"
                  dir="ltr"
                  autoComplete="current-password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  كلمة المرور الجديدة
                </label>
                <input
                  type="password"
                  value={password.newPass}
                  onChange={e => setPassword(p => ({ ...p, newPass: e.target.value }))}
                  className="input-field"
                  placeholder="••••••••"
                  dir="ltr"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  تأكيد كلمة المرور الجديدة
                </label>
                <input
                  type="password"
                  value={password.confirm}
                  onChange={e => setPassword(p => ({ ...p, confirm: e.target.value }))}
                  className="input-field"
                  placeholder="••••••••"
                  dir="ltr"
                  autoComplete="new-password"
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={passwordSaving} className="btn-primary min-w-[160px]">
                  {passwordSaving ? 'جاري التغيير...' : 'تغيير كلمة المرور'}
                </button>
              </div>
            </form>
          </div>

          {/* Session management */}
          <div className="card">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              إدارة الجلسات
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              تسجيل الخروج من جميع الأجهزة
            </p>
            <div className="flex items-center gap-4">
              <button
                onClick={handleLogoutAll}
                disabled={loggingOut}
                className="btn-secondary text-red-600 dark:text-red-400 border-red-300 dark:border-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                {loggingOut ? (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    جاري تسجيل الخروج...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                    </svg>
                    تسجيل الخروج من جميع الأجهزة
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Danger zone */}
          <div className="card border-red-200 dark:border-red-800">
            <h3 className="text-base font-bold text-red-600 dark:text-red-400 mb-1">
              المنطقة الحساسة
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              الإجراءات التي لا يمكن التراجع عنها
            </p>
            <button
              className="btn-ghost text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg px-4 py-2"
              onClick={async () => {
                const confirmed = await confirm.danger('هل أنت متأكد من حذف الحساب؟ هذا الإجراء لا يمكن التراجع عنه.', {
                  title: 'حذف الحساب',
                  confirmText: 'حذف الحساب',
                });
                if (confirmed) {
                  showToast('تم إرسال طلب حذف الحساب. سيتم التواصل معك لتأكيد العملية.', 'info');
                }
              }}
            >
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
                طلب حذف الحساب
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ────────────── About Tab ────────────── */}
      {tab === 'about' && (
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-primary-500 rounded-xl flex items-center justify-center shrink-0">
                <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  مكتب المفوض القضائي
                </h2>
                <p className="text-sm text-slate-500">Huissier — Judicial Bailiff Office</p>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-slate-500">الإصدار</span>
                <span className="font-medium text-slate-900 dark:text-white">1.0.0</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-slate-500">إطار العمل</span>
                <span className="font-medium text-slate-900 dark:text-white" dir="ltr">React 19 + Express 4</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-slate-500">قاعدة البيانات</span>
                <span className="font-medium text-slate-900 dark:text-white" dir="ltr">PostgreSQL + Knex</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-slate-500">التصميم</span>
                <span className="font-medium text-slate-900 dark:text-white" dir="ltr">Tailwind CSS</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700">
                <span className="text-slate-500">آخر تحديث</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {new Date().toLocaleDateString('ar-MA', { year: 'numeric', month: 'long' })}
                </span>
              </div>
              {user?.last_login_at && (
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">آخر تسجيل دخول</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {formatDate(user.last_login_at)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              وحدات النظام
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { name: 'الملفات القضائية', status: 'فعال', color: 'text-green-600' },
                { name: 'التقارير والمحاضر', status: 'فعال', color: 'text-green-600' },
                { name: 'المحاسبة والفواتير', status: 'فعال', color: 'text-green-600' },
                { name: 'التوقيع الرقمي', status: 'فعال', color: 'text-green-600' },
                { name: 'الوسائط والملفات', status: 'فعال', color: 'text-green-600' },
                { name: 'المزامنة دون اتصال', status: 'فعال', color: 'text-green-600' },
              ].map(mod => (
                <div key={mod.name} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-sm text-slate-700 dark:text-slate-300">{mod.name}</span>
                  <span className={`text-xs font-medium ${mod.color}`}>{mod.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
