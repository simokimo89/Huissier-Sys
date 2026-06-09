import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../context/ToastContext';
import { filesApi } from '../services/api';

const FILE_TYPES = ['تبليغ', 'تنفيذ', 'حجز', 'إعلان'];
const FILE_STATUSES = [
  { value: '', label: 'جميع الحالات' },
  { value: 'open', label: 'مفتوح' },
  { value: 'closed', label: 'مغلق' },
  { value: 'draft', label: 'مسودة' },
];

const STATUS_CONFIG = {
  open: { label: 'مفتوح', className: 'badge-success' },
  closed: { label: 'مغلق', className: 'badge-warning' },
  draft: { label: 'مسودة', className: 'badge-info' },
};

const TYPE_CONFIG = {
  'تبليغ': { label: 'تبليغ', color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' },
  'تنفيذ': { label: 'تنفيذ', color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20' },
  'حجز': { label: 'حجز', color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20' },
  'إعلان': { label: 'إعلان', color: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20' },
};

const sampleFiles = [
  { id: '1', file_number: '2025/123', type: 'تبليغ', plaintiff_name: 'أحمد البكري', defendant_name: 'محمد الفاسي', status: 'open', created_at: '2025-06-01' },
  { id: '2', file_number: '2025/124', type: 'تنفيذ', plaintiff_name: 'فاطمة المراكشي', defendant_name: 'عمر السوسي', status: 'open', created_at: '2025-06-02' },
  { id: '3', file_number: '2025/125', type: 'حجز', plaintiff_name: 'خالد الرباطي', defendant_name: 'سارة البيضاء', status: 'closed', created_at: '2025-05-28' },
  { id: '4', file_number: '2025/126', type: 'تبليغ', plaintiff_name: 'يوسف طنجة', defendant_name: 'نادية الصويرة', status: 'open', created_at: '2025-06-05' },
  { id: '5', file_number: '2025/127', type: 'إعلان', plaintiff_name: 'الحسن وجدة', defendant_name: 'كريمة القنيطرة', status: 'draft', created_at: '2025-06-07' },
];

const INITIAL_FORM = {
  type: 'تبليغ',
  plaintiff_name: '',
  defendant_name: '',
  subject: '',
  description: '',
  court_name: '',
  decision_number: '',
  address: '',
};

export default function Files() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const { showToast } = useToast();

  const [saving, setSaving] = useState(false);

  // Detail view
  const [selectedFile, setSelectedFile] = useState(null);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (searchTerm) params.search = searchTerm;

      const res = await filesApi.list(params);
      setFiles(res.data);
    } catch (err) {
      setError(err.message);
      // Fallback to sample data with client-side filtering
      let filtered = [...sampleFiles];
      if (statusFilter) filtered = filtered.filter(f => f.status === statusFilter);
      if (searchTerm) filtered = filtered.filter(f =>
        f.file_number.includes(searchTerm) ||
        f.plaintiff_name.includes(searchTerm) ||
        f.defendant_name.includes(searchTerm)
      );
      setFiles(filtered);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // ─── Modal handlers ──────────────────────────────────

  const openCreateModal = () => {
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const updateForm = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) setFormErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const validateForm = () => {
    const errs = {};
    if (!form.type) errs.type = 'النوع مطلوب';
    if (!form.plaintiff_name.trim()) errs.plaintiff_name = 'اسم الطالب مطلوب';
    if (!form.defendant_name.trim()) errs.defendant_name = 'اسم المطلوب مطلوب';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      await filesApi.create(form);
      setModalOpen(false);
      fetchFiles();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  // ─── Render ──────────────────────────────────────────

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            الملفات
          </h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">إدارة ومتابعة الملفات القضائية</p>
        </div>
        <button onClick={openCreateModal} className="btn-primary">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          ملف جديد
        </button>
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
              placeholder="بحث برقم الملف أو اسم الطرف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pr-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field sm:w-48"
          >
            {FILE_STATUSES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Files Table */}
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
            <button onClick={fetchFiles} className="btn-ghost mt-2">إعادة المحاولة</button>
          </div>
        ) : files.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500 dark:text-slate-400">
            <svg className="w-12 h-12 mb-3" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
            <p>لا توجد ملفات</p>
            <button onClick={openCreateModal} className="btn-primary mt-3">إنشاء ملف جديد</button>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">رقم الملف</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">النوع</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الطالب</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">المطلوب</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الحالة</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">التاريخ</th>
                    <th className="px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {files.map((file) => (
                    <tr key={file.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                        {file.file_number}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-1 rounded ${TYPE_CONFIG[file.type]?.color || ''}`}>
                          {file.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {file.plaintiff_name}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {file.defendant_name}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge text-xs ${STATUS_CONFIG[file.status]?.className || ''}`}>
                          {STATUS_CONFIG[file.status]?.label || file.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {new Date(file.created_at).toLocaleDateString('ar-MA')}
                      </td>
                      <td className="px-4 py-3">
                        <button className="btn-ghost text-sm py-1">
                          عرض
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-700">
              {files.map((file) => (
                <div key={file.id} className="p-4 space-y-2 hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {file.file_number}
                    </span>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${TYPE_CONFIG[file.type]?.color || ''}`}>
                      {file.type}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="text-slate-400">الطالب: </span>{file.plaintiff_name}
                    <span className="mx-2">|</span>
                    <span className="text-slate-400">المطلوب: </span>{file.defendant_name}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`badge text-xs ${STATUS_CONFIG[file.status]?.className || ''}`}>
                      {STATUS_CONFIG[file.status]?.label || file.status}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(file.created_at).toLocaleDateString('ar-MA')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Create File Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">ملف جديد</h2>
              <button onClick={() => setModalOpen(false)} className="btn-ghost p-1.5 rounded-lg" aria-label="إغلاق">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* File Type */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  نوع الملف <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {FILE_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => updateForm('type', type)}
                      className={`px-4 py-3 rounded-lg text-sm font-medium border transition-all ${
                        form.type === type
                          ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-500 text-primary-700 dark:text-primary-300'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:border-slate-400'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Parties */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    الطالب <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.plaintiff_name}
                    onChange={(e) => updateForm('plaintiff_name', e.target.value)}
                    className={`input-field ${formErrors.plaintiff_name ? 'border-red-500' : ''}`}
                    placeholder="اسم الطالب"
                  />
                  {formErrors.plaintiff_name && <p className="mt-1 text-xs text-red-500">{formErrors.plaintiff_name}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    المطلوب <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.defendant_name}
                    onChange={(e) => updateForm('defendant_name', e.target.value)}
                    className={`input-field ${formErrors.defendant_name ? 'border-red-500' : ''}`}
                    placeholder="اسم المطلوب"
                  />
                  {formErrors.defendant_name && <p className="mt-1 text-xs text-red-500">{formErrors.defendant_name}</p>}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">الموضوع</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => updateForm('subject', e.target.value)}
                  className="input-field"
                  placeholder="موضوع القضية"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">الوصف</label>
                <textarea
                  value={form.description}
                  onChange={(e) => updateForm('description', e.target.value)}
                  rows="3"
                  className="input-field resize-none"
                  placeholder="وصف الملف..."
                />
              </div>

              {/* Court & Decision */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">المحكمة</label>
                  <input
                    type="text"
                    value={form.court_name}
                    onChange={(e) => updateForm('court_name', e.target.value)}
                    className="input-field"
                    placeholder="اسم المحكمة"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">رقم القرار</label>
                  <input
                    type="text"
                    value={form.decision_number}
                    onChange={(e) => updateForm('decision_number', e.target.value)}
                    className="input-field"
                    placeholder="رقم القرار"
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">عنوان التبليغ</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => updateForm('address', e.target.value)}
                  className="input-field"
                  placeholder="عنوان التبليغ"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  إلغاء
                </button>
                <button type="submit" disabled={saving} className="btn-primary min-w-[120px]">
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      جاري الحفظ...
                    </span>
                  ) : 'إنشاء الملف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
