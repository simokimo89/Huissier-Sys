import { useConfirm } from '../context/ConfirmContext';

const VARIANT_CONFIG = {
  danger: {
    icon: (
      <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto">
        <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      </div>
    ),
    confirmClass: 'bg-red-600 hover:bg-red-700 active:bg-red-800 focus:ring-red-500 text-white',
    accent: 'bg-red-500',
  },
  primary: {
    icon: (
      <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mx-auto">
        <svg className="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
    ),
    confirmClass: 'bg-primary-600 hover:bg-primary-700 active:bg-primary-800 focus:ring-primary-500 text-white',
    accent: 'bg-primary-500',
  },
  warning: {
    icon: (
      <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto">
        <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      </div>
    ),
    confirmClass: 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 focus:ring-amber-500 text-white',
    accent: 'bg-amber-500',
  },
};

export default function ConfirmDialog() {
  const { confirmState, handleConfirm, handleCancel, handleBackdrop } = useConfirm();

  if (!confirmState.open) return null;

  const config = VARIANT_CONFIG[confirmState.variant] || VARIANT_CONFIG.danger;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={handleBackdrop}
      />

      {/* Dialog */}
      <div className="relative w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 animate-confirm-in overflow-hidden">
        {/* Accent top bar */}
        <div className={`h-1 shrink-0 ${config.accent}`} />

        <div className="p-6">
          {/* Icon */}
          {confirmState.icon || config.icon}

          {/* Title */}
          <h3 className="text-lg font-bold text-slate-900 dark:text-white text-center mt-4">
            {confirmState.title}
          </h3>

          {/* Message */}
          {confirmState.message && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 text-center leading-relaxed">
              {confirmState.message}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 pb-6">
          <button
            onClick={handleCancel}
            className="btn-secondary flex-1"
            autoFocus
          >
            {confirmState.cancelText}
          </button>
          <button
            onClick={handleConfirm}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold rounded-lg transition-all duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-800 min-h-touch shadow-sm hover:shadow-md ${config.confirmClass}`}
          >
            {confirmState.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
