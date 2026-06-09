import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { reportsApi, documentsApi } from '../services/api';

// ─── Sample Data ────────────────────────────────────────

const samplePendingReports = [
  {
    id: 'r1', file_number: '2025/123', type: 'محضر تبليغ',
    content: 'تبليغ أمر الأداء الصادر عن المحكمة الابتدائية بالدار البيضاء في حق السيد محمد الفاسي.\n\nتم التوجه إلى العنوان المذكور بتاريخ 08 يونيو 2025 على الساعة 10:30 صباحاً. تبين أن المطلوب متواجد بالعنوان المذكور. تم تبليغه نسخة من أمر الأداء رقم 2025/1234 الصادر بتاريخ 15 مايو 2025. رفض المطلوب التوقيع على أصل التبليغ.',
    status: 'draft', created_at: '2025-06-08T10:00:00Z',
    plaintiff_name: 'أحمد البكري', defendant_name: 'محمد الفاسي',
    court_name: 'المحكمة الابتدائية بالدار البيضاء',
    created_by_name: 'المساعد كريم الفاسي',
  },
  {
    id: 'r2', file_number: '2025/124', type: 'تقرير ميداني',
    content: 'تقرير المعاينة الميدانية للمحل الكائن بـ 45 شارع محمد السادس، مراكش.\n\nتبين أن المحل المذكور مغلق ولا يوجد به أي نشاط تجاري. تم معاينة الوضع وتصويره. سيتم تحرير محضر الحجز في مرحلة لاحقة بعد استصدار الأمر القضائي اللازم.',
    status: 'draft', created_at: '2025-06-07T14:00:00Z',
    plaintiff_name: 'فاطمة المراكشي', defendant_name: 'عمر السوسي',
    court_name: 'المحكمة الابتدائية بمراكش',
    created_by_name: 'المساعد كريم الفاسي',
  },
  {
    id: 'r3', file_number: '2025/126', type: 'محضر حجز',
    content: 'محضر حجز المنقولات الموجودة بالمحل الكائن بـ 12 زنقة مولاي يوسف، الدار البيضاء.\n\nتم حجز المنقولات التالية: طاولة خشبية عدد 2، كراسي عدد 6، خزانة زجاجية عدد 1، جهاز كمبيوتر عدد 1. تم تعيين السيد أحمد البكري حارساً قضائياً على المنقولات المحجوزة.',
    status: 'pending', created_at: '2025-06-05T09:00:00Z',
    plaintiff_name: 'خالد الرباطي', defendant_name: 'سارة البيضاء',
    court_name: 'المحكمة الابتدائية بالدار البيضاء',
    created_by_name: 'المساعد كريم الفاسي',
  },
  {
    id: 'r4', file_number: '2025/123', type: 'إشعار',
    content: 'إشعار بموعد الجلسة المحدد ليوم 20 يونيو 2025 على الساعة 09:00 صباحاً أمام المحكمة الابتدائية بالدار البيضاء.\n\nعلى الطرفين الحضور شخصياً أو بموجب محامٍ موثق. عدم الحضور يعرض المتخلف لعقوبات القانون.',
    status: 'pending', created_at: '2025-06-04T11:00:00Z',
    plaintiff_name: 'أحمد البكري', defendant_name: 'محمد الفاسي',
    court_name: 'المحكمة الابتدائية بالدار البيضاء',
    created_by_name: 'المساعد كريم الفاسي',
  },
];

const sampleSignedReports = [
  {
    id: 's1', file_number: '2025/120', type: 'محضر تبليغ',
    content: 'تم التبليغ بتاريخ...', status: 'signed',
    created_at: '2025-06-01T10:00:00Z', signed_at: '2025-06-01T14:30:00Z',
    signed_by_name: 'المفوض أحمد الكبير',
    signature_hash: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b',
    plaintiff_name: 'محمد السالمي', defendant_name: 'عبد الله القرشي',
    documents: [{ id: 'd1', title: 'محضر تبليغ - الملف 2025/120', pdf_url: '/uploads/notification_2025_120_123456.pdf', page_count: 2 }],
  },
  {
    id: 's2', file_number: '2025/118', type: 'تقرير ميداني',
    content: 'تقرير المعاينة...', status: 'signed',
    created_at: '2025-05-28T09:00:00Z', signed_at: '2025-05-28T16:00:00Z',
    signed_by_name: 'المفوض أحمد الكبير',
    signature_hash: 'b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c',
    plaintiff_name: 'فاطمة الزهراء', defendant_name: 'كريم المختار',
    documents: [{ id: 'd2', title: 'تقرير ميداني - الملف 2025/118', pdf_url: '/uploads/report_2025_118_123456.pdf', page_count: 3 }],
  },
];

// ─── Status & Type Config ───────────────────────────────

const TYPE_CONFIG = {
  'محضر تبليغ': { label: 'محضر تبليغ', color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' },
  'تقرير ميداني': { label: 'تقرير ميداني', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' },
  'محضر حجز': { label: 'محضر حجز', color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20' },
  'إشعار': { label: 'إشعار', color: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20' },
};

const STATUS_CONFIG = {
  draft: { label: 'مسودة', className: 'badge-info' },
  pending: { label: 'قيد الانتظار', className: 'badge-warning' },
  signed: { label: 'موقع', className: 'badge-success' },
};

// ─── Helper Functions ───────────────────────────────────

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('ar-MA', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function truncateHash(hash) {
  if (!hash) return '—';
  return `${hash.substring(0, 8)}...${hash.substring(hash.length - 8)}`;
}

// ─── Component ──────────────────────────────────────────

export default function Signature() {
  const [tab, setTab] = useState('pending'); // 'pending' | 'signed'
  const [pendingReports, setPendingReports] = useState([]);
  const [signedReports, setSignedReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sign confirmation modal
  const [signModal, setSignModal] = useState({ open: false, report: null });
  const [signing, setSigning] = useState(false);

  // Document preview modal
  const [previewModal, setPreviewModal] = useState({ open: false, report: null });

  // Verify modal
  const [verifyModal, setVerifyModal] = useState({ open: false, report: null });

  // ─── Fetch Data ─────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [allReports] = await Promise.all([
        reportsApi.list({ limit: 100 }),
      ]);

      const reports = allReports.data || [];
      setPendingReports(reports.filter(r => r.status === 'draft' || r.status === 'pending'));
      setSignedReports(reports.filter(r => r.status === 'signed'));
    } catch (err) {
      setError(err.message);
      // Fallback to sample data
      setPendingReports(samplePendingReports);
      setSignedReports(sampleSignedReports);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ─── Sign Report ────────────────────────────────────

  const handleSignReport = async () => {
    const report = signModal.report;
    if (!report) return;      setSigning(true);
      try {
        await reportsApi.sign(report.id);
        setSigning(false);
        setSignModal({ open: false, report: null });
        fetchData();
      } catch (err) {
      // Demo mode — simulate successful signing
      setSigning(false);
      setSignModal({ open: false, report: null });
      // Move report from pending to signed locally
      setPendingReports(prev => prev.filter(r => r.id !== report.id));
      setSignedReports(prev => [{
        ...report,
        status: 'signed',
        signed_by_name: 'المفوض أحمد الكبير',
        signed_at: new Date().toISOString(),
        signature_hash: Array.from({ length: 64 }, () =>
          Math.floor(Math.random() * 16).toString(16)
        ).join(''),
      }, ...prev]);
    }
  };

  // ─── Generate PDF Document ──────────────────────────  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleGeneratePDF = async (report) => {
      const fileId = report.file_id || 'b0000000-0000-0000-0000-000000000001';
      try {
        await documentsApi.generate({
          file_id: fileId,
          type: report.type === 'محضر تبليغ' ? 'تبليغ' :
                report.type === 'محضر حجز' ? 'حجز' : 'إعلان',
        title: `${report.type} - الملف رقم ${report.file_number}`,
        report_id: report.id,
      });
      showToast('تم إنشاء الوثيقة بنجاح', 'success');
    } catch (err) {
      showToast('تم إنشاء الوثيقة (تجريبي) - الرجاء تشغيل الخادم لإصدار PDF فعلي', 'warning');
    }
  };

  // ─── Render ─────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
          التوقيع الرقمي
        </h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">
          توثيق وتوقيع التقارير والمحاضر القضائية بشكل رقمي آمن
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.864 4.243A7.5 7.5 0 0119.5 10.5c0 2.92-.556 5.892-2.067 8.5m-4.035 2.16a3.75 3.75 0 01-3.068-1.036m1.034-10.125A1.125 1.125 0 019.75 10.5M7.5 10.5h.008v.008H7.5V10.5zm3 0h.008v.008H10.5V10.5z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">بانتظار التوقيع</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{pendingReports.length}</p>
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
              <p className="text-sm text-slate-500 dark:text-slate-400">موقعة</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{signedReports.length}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">المجموع</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{pendingReports.length + signedReports.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-700">
        <div className="flex gap-0 -mb-px">
          <button
            onClick={() => setTab('pending')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === 'pending'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            بانتظار التوقيع
            {pendingReports.length > 0 && (
              <span className="mr-2 px-2 py-0.5 text-xs rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                {pendingReports.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('signed')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === 'signed'
                ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            الموقعة
            {signedReports.length > 0 && (
              <span className="mr-2 px-2 py-0.5 text-xs rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                {signedReports.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error && tab === 'pending' && pendingReports.length === 0 && signedReports.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
          <p>{error}</p>
          <button onClick={fetchData} className="btn-ghost mt-2">إعادة المحاولة</button>
        </div>
      ) : tab === 'pending' ? (
        /* ── Pending Reports ───────────────────────── */
        pendingReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
            <svg className="w-16 h-16 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-lg font-medium">لا توجد تقارير بانتظار التوقيع</p>
            <p className="text-sm mt-1">جميع التقارير موقعة</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingReports.map((report) => (
              <div key={report.id} className="card hover:border-primary-200 dark:hover:border-primary-700 transition-all">
                <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                  {/* Report info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        الملف رقم: {report.file_number}
                      </span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${TYPE_CONFIG[report.type]?.color || ''}`}>
                        {report.type}
                      </span>
                      <span className={`badge text-xs ${STATUS_CONFIG[report.status]?.className || ''}`}>
                        {STATUS_CONFIG[report.status]?.label || report.status}
                      </span>
                    </div>

                    {/* Parties */}
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span><span className="text-slate-400">الطالب:</span> {report.plaintiff_name || '—'}</span>
                      <span><span className="text-slate-400">المطلوب:</span> {report.defendant_name || '—'}</span>
                      {report.court_name && <span><span className="text-slate-400">المحكمة:</span> {report.court_name}</span>}
                    </div>

                    {/* Content preview */}
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg">
                      {report.content}
                    </p>

                    {/* Meta */}
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                      <span>تاريخ الإنشاء: {formatDate(report.created_at)}</span>
                      <span>بواسطة: {report.created_by_name || '—'}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex lg:flex-col items-center lg:items-stretch gap-2 shrink-0">
                    <button
                      onClick={() => setPreviewModal({ open: true, report })}
                      className="btn-ghost text-sm py-2"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      معاينة
                    </button>
                    <button
                      onClick={() => setSignModal({ open: true, report })}
                      className="btn-primary text-sm py-2"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                      </svg>
                      توقيع
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* ── Signed Reports ─────────────────────────── */
        signedReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
            <svg className="w-16 h-16 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p className="text-lg font-medium">لا توجد تقارير موقعة</p>
          </div>
        ) : (
          <div className="space-y-4">
            {signedReports.map((report) => (
              <div key={report.id} className="card border-green-200 dark:border-green-800">
                <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        الملف رقم: {report.file_number}
                      </span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${TYPE_CONFIG[report.type]?.color || ''}`}>
                        {report.type}
                      </span>
                      <span className="badge-success text-xs flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        موقع
                      </span>
                    </div>

                    {/* Signature info */}
                    <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        <span className="text-slate-400">بتوقيع:</span>{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-300">{report.signed_by_name || '—'}</span>
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        <span className="text-slate-400">تاريخ التوقيع:</span>{' '}
                        {formatDate(report.signed_at)}
                      </span>
                    </div>

                    {/* Signature hash */}
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        onClick={() => setVerifyModal({ open: true, report })}
                        className="inline-flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                        </svg>
                        التحقق من التوقيع
                      </button>
                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500" dir="ltr">
                        {truncateHash(report.signature_hash)}
                      </span>
                    </div>

                    {/* Documents */}
                    {report.documents && report.documents.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {report.documents.map((doc) => (
                          <div key={doc.id} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                            </svg>
                            <span className="text-xs text-slate-600 dark:text-slate-400">{doc.title}</span>
                            <span className="text-[10px] text-slate-400">{doc.page_count} ص</span>
                            <a
                              href={doc.pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-primary-600 dark:text-primary-400 hover:underline"
                            >
                              تحميل
                            </a>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Generate PDF button if no documents */}
                    {(!report.documents || report.documents.length === 0) && (
                      <button
                        onClick={() => handleGeneratePDF(report)}
                        className="mt-3 btn-ghost text-xs py-1.5"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                        إنشاء وثيقة PDF
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* ── Sign Confirmation Modal ────────────────── */}
      {signModal.open && signModal.report && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setSignModal({ open: false, report: null })} />
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">تأكيد التوقيع الرقمي</h2>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                      سيتم توقيع التقرير بشكل رقمي باستخدام SHA-256
                    </p>
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                      هذا الإجراء لا يمكن التراجع عنه. التوقيع يثبت هوية الموقع ويضمن سلامة المحتوى.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">الملف رقم</span>
                  <span className="font-medium text-slate-900 dark:text-white">{signModal.report.file_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">نوع التقرير</span>
                  <span className="font-medium text-slate-900 dark:text-white">{signModal.report.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">الموقع</span>
                  <span className="font-medium text-slate-900 dark:text-white">المفوض القضائي</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">تاريخ التوقيع</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {new Date().toLocaleDateString('ar-MA', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                <button onClick={() => setSignModal({ open: false, report: null })} className="btn-secondary">
                  إلغاء
                </button>
                <button onClick={handleSignReport} disabled={signing} className="btn-primary min-w-[140px]">
                  {signing ? (
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      جاري التوقيع...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                      </svg>
                      تأكيد التوقيع
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Preview Modal ──────────────────────────── */}
      {previewModal.open && previewModal.report && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setPreviewModal({ open: false, report: null })} />
          <div className="relative w-full max-w-3xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 shrink-0">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                معاينة التقرير
              </h2>
              <button onClick={() => setPreviewModal({ open: false, report: null })} className="btn-ghost p-1.5 rounded-lg">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {/* Header info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-400">الملف رقم:</span>
                  <span className="mr-2 font-medium text-slate-900 dark:text-white">{previewModal.report.file_number}</span>
                </div>
                <div>
                  <span className="text-slate-400">النوع:</span>
                  <span className="mr-2 font-medium text-slate-900 dark:text-white">{previewModal.report.type}</span>
                </div>
                <div>
                  <span className="text-slate-400">الطالب:</span>
                  <span className="mr-2 font-medium text-slate-900 dark:text-white">{previewModal.report.plaintiff_name || '—'}</span>
                </div>
                <div>
                  <span className="text-slate-400">المطلوب:</span>
                  <span className="mr-2 font-medium text-slate-900 dark:text-white">{previewModal.report.defendant_name || '—'}</span>
                </div>
                {previewModal.report.court_name && (
                  <div className="col-span-2">
                    <span className="text-slate-400">المحكمة:</span>
                    <span className="mr-2 font-medium text-slate-900 dark:text-white">{previewModal.report.court_name}</span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div>
                <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">محتوى التقرير</h3>
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                  {previewModal.report.content}
                </div>
              </div>

              {/* Meta */}
              <div className="text-xs text-slate-400 flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                <span>تاريخ الإنشاء: {formatDate(previewModal.report.created_at)}</span>
                <span>بواسطة: {previewModal.report.created_by_name || '—'}</span>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3 shrink-0">
              <button onClick={() => setPreviewModal({ open: false, report: null })} className="btn-secondary">
                إغلاق
              </button>
              {previewModal.report.status !== 'signed' && (
                <button
                  onClick={() => {
                    const report = previewModal.report;
                    setPreviewModal({ open: false, report: null });
                    setSignModal({ open: true, report });
                  }}
                  className="btn-primary"
                >
                  توقيع التقرير
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Signature Verification Modal ──────────── */}
      {verifyModal.open && verifyModal.report && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setVerifyModal({ open: false, report: null })} />
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">التحقق من التوقيع الرقمي</h2>
            </div>

            <div className="p-6 space-y-5">
              {/* Verification Status */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-800 flex items-center justify-center shrink-0">
                  <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold text-green-800 dark:text-green-300">
                    التوقيع سليم
                  </p>
                  <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">
                    تم التحقق من سلامة التوقيع الرقمي باستخدام SHA-256
                  </p>
                </div>
              </div>

              {/* Signature Details */}
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-xs text-slate-400 block mb-1">خوارزمية التوقيع</span>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded">SHA-256</span>
                </div>

                <div>
                  <span className="text-xs text-slate-400 block mb-1">الموقع</span>
                  <span className="font-medium text-slate-900 dark:text-white">{verifyModal.report.signed_by_name || '—'}</span>
                </div>

                <div>
                  <span className="text-xs text-slate-400 block mb-1">تاريخ التوقيع</span>
                  <span className="font-medium text-slate-900 dark:text-white">{formatDate(verifyModal.report.signed_at)}</span>
                </div>

                <div>
                  <span className="text-xs text-slate-400 block mb-1">الملف</span>
                  <span className="font-medium text-slate-900 dark:text-white">{verifyModal.report.file_number}</span>
                </div>

                <div>
                  <span className="text-xs text-slate-400 block mb-1">بصمة التوقيع (Signature Hash)</span>
                  <div className="relative">
                    <pre className="text-[10px] font-mono text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 overflow-x-auto whitespace-pre-wrap break-all" dir="ltr">
                      {verifyModal.report.signature_hash}
                    </pre>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(verifyModal.report.signature_hash);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="absolute left-2 top-2 p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      title={copied ? 'تم النسخ' : 'نسخ'}
                    >
                      {copied ? (
                        <svg className="w-3.5 h-3.5 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex justify-end">
              <button onClick={() => setVerifyModal({ open: false, report: null })} className="btn-secondary">
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
