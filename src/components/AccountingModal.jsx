import { useState, useEffect } from 'react';

const ENTRY_TYPES = ['رسوم', 'مصاريف', 'دفعة', 'استرداد'];
const ENTRY_STATUSES = [
  { value: 'pending', label: 'قيد الانتظار' },
  { value: 'paid', label: 'مدفوع' },
  { value: 'cancelled', label: 'ملغي' },
];

const INITIAL_FORM = {
  type: 'رسوم',
  amount: '',
  description: '',
  status: 'pending',
  due_date: '',
  file_id: '',
};

export default function AccountingModal({ isOpen, onClose, onSave, entry }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Populate form when editing
  useEffect(() => {
    if (entry) {
      setForm({
        type: entry.type || 'رسوم',
        amount: entry.amount?.toString() || '',
        description: entry.description || '',
        status: entry.status || 'pending',
        due_date: entry.due_date?.split('T')[0] || '',
        file_id: entry.file_id || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [entry, isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  // Validate form
  const validate = () => {
    const newErrors = {};
    if (!form.type) newErrors.type = 'النوع مطلوب';
    if (!form.amount || parseFloat(form.amount) <= 0) {
      newErrors.amount = 'المبلغ يجب أن يكون أكبر من 0';
    }
    if (!form.description?.trim()) newErrors.description = 'الوصف مطلوب';
    if (form.description?.length > 500) newErrors.description = 'الوصف طويل جداً';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      await onSave({
        type: form.type,
        amount: parseFloat(form.amount),
        description: form.description.trim(),
        status: form.status,
        due_date: form.due_date || null,
        file_id: form.file_id || null,
      });
    } finally {
      setSaving(false);
    }
  };

  // Update form field
  const updateField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {entry ? 'تعديل القيد المحاسبي' : 'قيد محاسبي جديد'}
          </h2>
          <button
            onClick={onClose}
            className="btn-ghost p-1.5 rounded-lg"
            aria-label="إغلاق"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              النوع <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ENTRY_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => updateField('type', type)}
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
            {errors.type && <p className="mt-1 text-xs text-red-500">{errors.type}</p>}
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              المبلغ (DH) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(e) => updateField('amount', e.target.value)}
                className={`input-field pl-16 ${errors.amount ? 'border-red-500 focus:ring-red-500' : ''}`}
                placeholder="0.00"
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-medium">
                DH
              </span>
            </div>
            {errors.amount && <p className="mt-1 text-xs text-red-500">{errors.amount}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              الوصف <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              rows="3"
              className={`input-field resize-none ${errors.description ? 'border-red-500 focus:ring-red-500' : ''}`}
              placeholder="وصف القيد المحاسبي..."
            />
            <div className="flex justify-between mt-1">
              {errors.description
                ? <p className="text-xs text-red-500">{errors.description}</p>
                : <span />
              }
              <span className="text-xs text-slate-400">{form.description.length}/500</span>
            </div>
          </div>

          {/* Status + Due Date (row) */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                الحالة
              </label>
              <select
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                className="input-field"
              >
                {ENTRY_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                تاريخ الاستحقاق
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => updateField('due_date', e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {/* File ID (optional) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              رقم الملف (اختياري)
            </label>
            <input
              type="text"
              value={form.file_id}
              onChange={(e) => updateField('file_id', e.target.value)}
              className="input-field"
              placeholder="معرف الملف المرتبط"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary min-w-[120px]"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  جاري الحفظ...
                </span>
              ) : (
                entry ? 'تحديث' : 'إضافة'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
