import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { reportsApi } from '../services/api';

const REPORT_TYPES = ['محضر تبليغ', 'تقرير ميداني', 'محضر حجز', 'إشعار'];

const STATUS_CONFIG = {
  signed: { label: 'موقع', className: 'badge-success' },
  pending: { label: 'قيد الانتظار', className: 'badge-warning' },
  draft: { label: 'مسودة', className: 'badge-info' },
};

const sampleReports = [
  { id: '1', file_id: 'b1', file_number: '2025/123', type: 'محضر تبليغ', content: 'تم التبليغ بتاريخ...', status: 'signed', created_at: '2025-06-08T10:00:00Z' },
  { id: '2', file_id: 'b2', file_number: '2025/124', type: 'تقرير ميداني', content: 'تقرير المعاينة...', status: 'draft', created_at: '2025-06-07T14:00:00Z' },
  { id: '3', file_id: 'b3', file_number: '2025/126', type: 'محضر حجز', content: 'محضر حجز المنقولات...', status: 'signed', created_at: '2025-06-05T09:00:00Z' },
  { id: '4', file_id: 'b1', file_number: '2025/123', type: 'إشعار', content: 'إشعار بموعد الجلسة...', status: 'pending', created_at: '2025-06-04T11:00:00Z' },
];

export default function Reports() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { showToast } = useToast();

  // Create report modal
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ type: 'محضر تبليغ', file_number: '', content: '' });
  const [saving, setSaving] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportsApi.list({ limit: 50 });
      setReports(res.data);
    } catch (err) {
      setError(err.message);
      setReports(sampleReports);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await reportsApi.create({
        file_id: 'b0000000-0000-0000-0000-000000000001',
        type: form.type,
        content: form.content,
      });
      setCreateOpen(false);
      setForm({ type: 'محضر تبليغ', file_number: '', content: '' });
      fetchReports();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSign = async (id) => {
    try {
      await reportsApi.sign(id);
      fetchReports();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            التقارير
          </h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">إدارة التقارير والمحاضر القضائية</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="btn-primary">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
          </svg>
          تقرير جديد
        </button>
      </div>

      {/* Reports List */}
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
          <button onClick={fetchReports} className="btn-ghost mt-2">إعادة المحاولة</button>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
          <svg className="w-12 h-12 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
          </svg>
          <p>لا توجد تقارير</p>
          <button onClick={() => setCreateOpen(true)} className="btn-primary mt-3">إنشاء تقرير جديد</button>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <div key={report.id} className="card hover:border-primary-200 dark:hover:border-primary-700 transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      الملف رقم: {report.file_number || '—'}
                    </span>
                    <span className={`badge text-xs ${STATUS_CONFIG[report.status]?.className || ''}`}>
                      {STATUS_CONFIG[report.status]?.label || report.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {report.type}
                  </p>
                  {report.content && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {report.content}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                    {new Date(report.created_at).toLocaleDateString('ar-MA')}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {report.status === 'draft' && user?.role === 'officer' && (
                    <button
                      onClick={() => handleSign(report.id)}
                      className="btn-ghost text-sm py-1 text-primary-600 dark:text-primary-400"
                    >
                      توقيع
                    </button>
                  )}
                  <button className="btn-ghost text-sm py-1">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Report Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setCreateOpen(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">تقرير جديد</h2>
              <button onClick={() => setCreateOpen(false)} className="btn-ghost p-1.5 rounded-lg">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">نوع التقرير</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm(f => ({ ...f, type: e.target.value }))}
                  className="input-field"
                >
                  {REPORT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">المحتوى</label>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm(f => ({ ...f, content: e.target.value }))}
                  rows="6"
                  className="input-field resize-none"
                  placeholder="محتوى التقرير..."
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">إلغاء</button>
                <button type="submit" disabled={saving} className="btn-primary min-w-[120px]">
                  {saving ? 'جاري الحفظ...' : 'إنشاء التقرير'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
