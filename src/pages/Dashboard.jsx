import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { filesApi, reportsApi, accountingApi } from '../services/api';

const quickActions = [
  {
    title: 'ملف جديد',
    titleEn: 'New File',
    description: 'فتح ملف قضائي جديد',
    href: '/files/new',
    color: 'bg-primary-500',
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    title: 'تقرير ميداني',
    titleEn: 'Field Report',
    description: 'تسجيل تقرير ميداني جديد',
    href: '/reports/new',
    color: 'bg-emerald-500',
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
      </svg>
    ),
  },
  {
    title: 'توقيع رقمي',
    titleEn: 'Digital Signature',
    description: 'توثيق وتوقيع المستندات',
    href: '/signature',
    color: 'bg-amber-500',
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.864 4.243A7.5 7.5 0 0119.5 10.5c0 2.92-.556 5.892-2.067 8.5m-4.035 2.16a3.75 3.75 0 01-3.068-1.036m1.034-10.125A1.125 1.125 0 019.75 10.5M7.5 10.5h.008v.008H7.5V10.5zm3 0h.008v.008H10.5V10.5z" />
      </svg>
    ),
  },
  {
    title: 'الفواتير',
    titleEn: 'Invoices',
    description: 'إدارة الفواتير والمدفوعات',
    href: '/accounting',
    color: 'bg-violet-500',
    icon: (
      <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15a2.25 2.25 0 012.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
      </svg>
    ),
  },
];

function formatCurrency(amount) {
  return new Intl.NumberFormat('ar-MA', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ' DH';
}

const sampleStats = {
  activeFiles: '24',
  todayReports: '7',
  pendingPayments: { count: '12', amount: '4,500' },
  notifications: '5',
};

const sampleTasks = [
  { id: 1, title: 'تبليغ في الملف رقم 2025/123', status: 'urgent', dueDate: '2025-06-10', assignee: 'المفوض أحمد' },
  { id: 2, title: 'تحرير محضر جلسة', status: 'pending', dueDate: '2025-06-12', assignee: 'المفوض أحمد' },
  { id: 3, title: 'تسليم وثائق للمحكمة', status: 'pending', dueDate: '2025-06-11', assignee: 'المساعد كريم' },
  { id: 4, title: 'جرد الملف رقم 2025/089', status: 'completed', dueDate: '2025-06-08', assignee: 'المفوض أحمد' },
  { id: 5, title: 'متابعة دفعة مالية', status: 'urgent', dueDate: '2025-06-09', assignee: 'المحاسب سارة' },
];

export default function Dashboard() {
  const [stats, setStats] = useState(sampleStats);
  const [tasks] = useState(sampleTasks);

  // Try to fetch live data on mount
  useEffect(() => {
    async function fetchData() {
      try {
        const [filesRes, reportsRes, accountingRes] = await Promise.allSettled([
          filesApi.list({ limit: 1 }),
          reportsApi.list({ limit: 1 }),
          accountingApi.summary(),
        ]);

        const filesCount = filesRes.value?.pagination?.total;
        const reportsCount = reportsRes.value?.pagination?.total;
        const pendingTotal = accountingRes.value?.data?.by_status?.find(s => s.status === 'pending')?.total;

        setStats({
          activeFiles: filesCount != null ? String(filesCount) : sampleStats.activeFiles,
          todayReports: reportsCount != null ? String(reportsCount) : sampleStats.todayReports,
          pendingPayments: {
            count: String(accountingRes.value?.data?.by_status?.find(s => s.status === 'pending')?.count || sampleStats.pendingPayments.count),
            amount: pendingTotal ? formatCurrency(pendingTotal) : sampleStats.pendingPayments.amount,
          },
          notifications: '5',
        });
      } catch {
        // Use sample data
      }
    }
    fetchData();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
          مرحبا بك في مكتب المفوض القضائي
        </h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          {new Date().toLocaleDateString('ar-MA', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Files */}
        <div className="card">
          <div className="flex items-start justify-between">
            <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-green-600 dark:text-green-400">
              +3 هذا الأسبوع
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.activeFiles}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">الملفات النشطة</p>
          </div>
        </div>

        {/* Today's Reports */}
        <div className="card">
          <div className="flex items-start justify-between">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-green-600 dark:text-green-400">
              +2 اليوم
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.todayReports}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">تقارير اليوم</p>
          </div>
        </div>

        {/* Pending Payments */}
        <div className="card">
          <div className="flex items-start justify-between">
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
              {stats.pendingPayments.amount} DH
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.pendingPayments.count}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">مدفوعات معلقة</p>
          </div>
        </div>

        {/* Notifications */}
        <div className="card">
          <div className="flex items-start justify-between">
            <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
            </div>
            <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
              جديدة
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.notifications}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">إشعارات</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
          إجراءات سريعة
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.href}
              className="card group hover:border-primary-200 dark:hover:border-primary-700 transition-all duration-200 cursor-pointer"
            >
              <div className={`w-14 h-14 rounded-xl ${action.color} flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform duration-200`}>
                {action.icon}
              </div>
              <h3 className="mt-4 font-semibold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                {action.title}
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {action.description}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Pending Tasks */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            المهام المعلقة
          </h2>
          <button className="btn-ghost text-sm">
            عرض الكل
          </button>
        </div>
        <div className="card p-0 overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-4 p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div
                  className={`w-3 h-3 rounded-full shrink-0 ${
                    task.status === 'urgent'
                      ? 'bg-red-500'
                      : task.status === 'completed'
                      ? 'bg-green-500'
                      : 'bg-amber-500'
                  }`}
                />

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {task.assignee} • {new Date(task.dueDate).toLocaleDateString('ar-MA')}
                  </p>
                </div>

                <span
                  className={`badge text-xs ${
                    task.status === 'urgent'
                      ? 'badge-danger'
                      : task.status === 'completed'
                      ? 'badge-success'
                      : 'badge-warning'
                  }`}
                >
                  {task.status === 'urgent'
                    ? 'عاجل'
                    : task.status === 'completed'
                    ? 'مكتمل'
                    : 'قيد الانتظار'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
