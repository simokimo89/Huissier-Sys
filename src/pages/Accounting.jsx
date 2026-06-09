import { useState, useEffect, useCallback } from 'react';
import AccountingModal from '../components/AccountingModal';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../hooks/useConfirm';
import { accountingApi } from '../services/api';

const ENTRY_TYPES = ['رسوم', 'مصاريف', 'دفعة', 'استرداد'];
const ENTRY_STATUSES = ['pending', 'paid', 'cancelled'];

const STATUS_CONFIG = {
  pending: { label: 'قيد الانتظار', className: 'badge-warning' },
  paid: { label: 'مدفوع', className: 'badge-success' },
  cancelled: { label: 'ملغي', className: 'badge-danger' },
};

const TYPE_CONFIG = {
  'رسوم': { label: 'رسوم', color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' },
  'مصاريف': { label: 'مصاريف', color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20' },
  'دفعة': { label: 'دفعة', color: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20' },
  'استرداد': { label: 'استرداد', color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20' },
};

function formatCurrency(amount) {
  return new Intl.NumberFormat('ar-MA', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ' DH';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('ar-MA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function Accounting() {
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [filters, setFilters] = useState({
    status: '',
    type: '',
    search: '',
    page: 1,
    limit: 20,
  });

  // Pagination
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  const { showToast } = useToast();
  const confirm = useConfirm();

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);

  // ─── Fetch data ─────────────────────────────────────

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: filters.page, limit: filters.limit };
      if (filters.status) params.status = filters.status;
      if (filters.type) params.type = filters.type;
      if (filters.search) params.search = filters.search;

      const [entriesRes, summaryRes] = await Promise.all([
        accountingApi.list(params),
        accountingApi.summary(),
      ]);

      setEntries(entriesRes.data);
      setPagination(entriesRes.pagination);
      setSummary(summaryRes.data);
    } catch (err) {
      setError(err.message);
      // Use sample data as fallback for demo
      setEntries(getSampleEntries());
      setSummary(getSampleSummary());
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  // ─── Handlers ───────────────────────────────────────

  const handleCreate = () => {
    setEditingEntry(null);
    setModalOpen(true);
  };

  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setModalOpen(true);
  };

  const handleSave = async (formData) => {
    try {
      if (editingEntry) {
        await accountingApi.update(editingEntry.id, formData);
      } else {
        await accountingApi.create(formData);
      }
      setModalOpen(false);
      fetchEntries();
    } catch (err) {
      // If backend is not available, handle locally
      showToast(err.message, 'error');
    }
  };

  const handleStatusChange = async (entry, newStatus) => {
    try {
      await accountingApi.update(entry.id, { status: newStatus });
      fetchEntries();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (entry) => {
    const confirmed = await confirm.danger(`هل أنت متأكد من إلغاء القيد "${entry.invoice_number}"؟`, {
      title: 'إلغاء القيد المحاسبي',
      confirmText: 'إلغاء القيد',
    });
    if (!confirmed) return;
    try {
      await accountingApi.delete(entry.id);
      fetchEntries();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // ─── Render ─────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            المحاسبة والفواتير
          </h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            إدارة القيود المحاسبية والفواتير
          </p>
        </div>
        <button onClick={handleCreate} className="btn-primary">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          قيد جديد
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Pending */}
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">المستحق</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {formatCurrency(summary.by_status?.find(s => s.status === 'pending')?.total || 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Total Paid */}
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">المدفوع</p>
                <p className="text-xl font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(summary.by_status?.find(s => s.status === 'paid')?.total || 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Total Entries */}
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">إجمالي القيود</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {summary.grand_total?.count || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Grand Total */}
          <div className="card">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125V9M7.5 12h9m-9 3.75h9" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">المجموع العام</p>
                <p className="text-xl font-bold text-violet-600 dark:text-violet-400">
                  {formatCurrency(summary.grand_total?.total || 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Type Breakdown (mini chart alternative) */}
      {summary?.by_type && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {summary.by_type.map((item) => (
            <div key={item.type} className="card !p-3 flex items-center justify-between">
              <span className={`text-sm font-medium px-2 py-1 rounded ${TYPE_CONFIG[item.type]?.color || ''}`}>
                {item.type}
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {parseInt(item.count)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              placeholder="بحث برقم الفاتورة أو الوصف..."
              value={filters.search}
              onChange={(e) => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))}
              className="input-field pr-10"
            />
          </div>

          {/* Status filter */}
          <select
            value={filters.status}
            onChange={(e) => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}
            className="input-field sm:w-40"
          >
            <option value="">جميع الحالات</option>
            {ENTRY_STATUSES.map(s => (
              <option key={s} value={s}>{STATUS_CONFIG[s]?.label || s}</option>
            ))}
          </select>

          {/* Type filter */}
          <select
            value={filters.type}
            onChange={(e) => setFilters(f => ({ ...f, type: e.target.value, page: 1 }))}
            className="input-field sm:w-40"
          >
            <option value="">جميع الأنواع</option>
            {ENTRY_TYPES.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Entries Table */}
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
            <button onClick={fetchEntries} className="btn-ghost mt-2">إعادة المحاولة</button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
            <svg className="w-12 h-12 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p>لا توجد قيود محاسبية</p>
            <button onClick={handleCreate} className="btn-primary mt-3">إضافة قيد جديد</button>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">رقم الفاتورة</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">النوع</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الوصف</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">المبلغ</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الحالة</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">التاريخ</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                        {entry.invoice_number || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-1 rounded ${TYPE_CONFIG[entry.type]?.color || ''}`}>
                          {entry.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 max-w-[200px] truncate">
                        {entry.description}
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-slate-900 dark:text-white">
                        {formatCurrency(entry.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={entry.status}
                          onChange={(e) => handleStatusChange(entry, e.target.value)}
                          className={`text-xs border-0 bg-transparent cursor-pointer font-medium ${STATUS_CONFIG[entry.status]?.className || ''}`}
                        >
                          {ENTRY_STATUSES.map(s => (
                            <option key={s} value={s}>{STATUS_CONFIG[s]?.label || s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {formatDate(entry.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEdit(entry)}
                            className="btn-ghost p-1.5"
                            title="تعديل"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                            </svg>
                          </button>
                          {entry.status === 'paid' && (
                            <button
                              className="btn-ghost p-1.5"
                              title="تحميل الفاتورة"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(entry)}
                            className="btn-ghost p-1.5 text-red-500 hover:text-red-600"
                            title="إلغاء"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
              {entries.map((entry) => (
                <div key={entry.id} className="p-4 space-y-3 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {entry.invoice_number || '—'}
                    </span>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${TYPE_CONFIG[entry.type]?.color || ''}`}>
                      {entry.type}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{entry.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-slate-900 dark:text-white">
                      {formatCurrency(entry.amount)}
                    </span>
                    <span className={`badge text-xs ${STATUS_CONFIG[entry.status]?.className || ''}`}>
                      {STATUS_CONFIG[entry.status]?.label || entry.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{formatDate(entry.created_at)}</span>
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(entry)} className="text-primary-500 font-medium">تعديل</button>
                      <button onClick={() => handleDelete(entry)} className="text-red-500 font-medium">إلغاء</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            إجمالي {pagination.total} قيد
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={filters.page <= 1}
              onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
              className="btn-ghost text-sm disabled:opacity-50"
            >
              السابق
            </button>
            <span className="text-sm text-slate-600 dark:text-slate-400">
              الصفحة {filters.page} من {pagination.totalPages}
            </span>
            <button
              disabled={filters.page >= pagination.totalPages}
              onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
              className="btn-ghost text-sm disabled:opacity-50"
            >
              التالي
            </button>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      <AccountingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        entry={editingEntry}
      />
    </div>
  );
}

// ─── Sample Data for Demo ───────────────────────────────

function getSampleEntries() {
  return [
    {
      id: '1', invoice_number: 'INV-2025-00001', type: 'رسوم',
      description: 'رسوم تبليغ الملف رقم 2025/123', amount: 1500.00,
      status: 'paid', created_at: '2025-06-01T10:00:00Z', file_number: '2025/123',
    },
    {
      id: '2', invoice_number: 'INV-2025-00002', type: 'مصاريف',
      description: 'مصاريف تنقل - تبليغ الدار البيضاء', amount: 350.00,
      status: 'paid', created_at: '2025-06-02T14:30:00Z', file_number: '2025/123',
    },
    {
      id: '3', invoice_number: 'INV-2025-00003', type: 'دفعة',
      description: 'دفعة أولى من الأستاذ أحمد البكري', amount: 5000.00,
      status: 'paid', created_at: '2025-06-03T09:15:00Z', file_number: '2025/123',
    },
    {
      id: '4', invoice_number: 'INV-2025-00004', type: 'رسوم',
      description: 'رسوم تنفيذ الملف رقم 2025/124', amount: 2500.00,
      status: 'pending', created_at: '2025-06-05T11:00:00Z', file_number: '2025/124',
    },
    {
      id: '5', invoice_number: 'INV-2025-00005', type: 'استرداد',
      description: 'استرداد رسوم - إلغاء الملف 2025/120', amount: 800.00,
      status: 'cancelled', created_at: '2025-06-06T16:00:00Z', file_number: '2025/120',
    },
    {
      id: '6', invoice_number: 'INV-2025-00006', type: 'مصاريف',
      description: 'مصاريف طباعة وتوثيق', amount: 120.00,
      status: 'pending', created_at: '2025-06-07T08:45:00Z', file_number: '2025/125',
    },
    {
      id: '7', invoice_number: 'INV-2025-00007', type: 'دفعة',
      description: 'الدفعة الثانية - الملف 2025/123', amount: 3000.00,
      status: 'pending', created_at: '2025-06-08T13:20:00Z', file_number: '2025/123',
    },
  ];
}

function getSampleSummary() {
  return {
    by_status: [
      { status: 'pending', total: 5620, count: 3 },
      { status: 'paid', total: 6850, count: 3 },
      { status: 'cancelled', total: 800, count: 1 },
    ],
    by_type: [
      { type: 'رسوم', total: 4000, count: 2 },
      { type: 'مصاريف', total: 470, count: 2 },
      { type: 'دفعة', total: 8000, count: 2 },
      { type: 'استرداد', total: 800, count: 1 },
    ],
    grand_total: { total: 13270, count: 7 },
  };
}
