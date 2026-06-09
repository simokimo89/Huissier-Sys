import { useEffect, useRef } from 'react';
import { useToast } from '../context/ToastContext';

const TYPE_CONFIG = {
  success: {
    icon: (
      <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    bg: 'bg-white dark:bg-slate-800 border-green-400 dark:border-green-600',
    accent: 'bg-green-500',
  },
  error: {
    icon: (
      <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
      </svg>
    ),
    bg: 'bg-white dark:bg-slate-800 border-red-400 dark:border-red-600',
    accent: 'bg-red-500',
  },
  warning: {
    icon: (
      <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
      </svg>
    ),
    bg: 'bg-white dark:bg-slate-800 border-amber-400 dark:border-amber-600',
    accent: 'bg-amber-500',
  },
  info: {
    icon: (
      <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
      </svg>
    ),
    bg: 'bg-white dark:bg-slate-800 border-blue-400 dark:border-blue-600',
    accent: 'bg-blue-500',
  },
};

const SWIPE_THRESHOLD = 80;

export default function ToastContainer() {
  const { toasts, dismissToast, dismissAllToasts } = useToast();
  const swipeState = useRef(new Map());

  // Dismiss all toasts on Escape
  useEffect(() => {
    if (toasts.length === 0) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        dismissAllToasts();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [toasts.length, dismissAllToasts]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col items-end pointer-events-none w-full max-w-sm">
      {/* Clear all button — shown when 2+ toasts are visible */}
      {toasts.length >= 2 && (
        <button
          onClick={dismissAllToasts}
          className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full
                     bg-slate-800/80 dark:bg-slate-700/80 backdrop-blur-sm
                     text-white text-xs font-medium
                     hover:bg-slate-700 dark:hover:bg-slate-600
                     transition-all duration-200 active:scale-95"
          aria-label="إخفاء الكل"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
          إخفاء الكل ({toasts.length})
        </button>
      )}
      {toasts.map((toast, index) => {
        const config = TYPE_CONFIG[toast.type] || TYPE_CONFIG.info;
        const stackIndex = index;
        const offset = stackIndex * -14;
        const scale = 1 - stackIndex * 0.035;
        const zIdx = toasts.length - stackIndex;
        return (
          // Outer wrapper: handles stacking transforms (scale + margin) separately
          // from the slide animation so they don't conflict on the same CSS property
          <div
            key={toast.id}
            style={{
              marginTop: stackIndex > 0 ? `${offset}px` : 0,
              zIndex: zIdx,
              transform: `scale(${Math.max(scale, 0.82)})`,
            }}
            className={`pointer-events-auto w-full relative transition-all duration-300 ease-in-out ${
              stackIndex === 0 ? 'shadow-lg' : stackIndex === 1 ? 'shadow-md' : 'shadow-sm'
            }`}
          >
            {/* Inner: slide animation lives here, separate from stacking transforms */}
            <div
              onTouchStart={(e) => {
                const touch = e.touches[0];
                swipeState.current.set(toast.id, { startX: touch.clientX, curX: touch.clientX });
              }}
              onTouchMove={(e) => {
                const s = swipeState.current.get(toast.id);
                if (!s) return;
                const touch = e.touches[0];
                s.curX = touch.clientX;
                const dx = s.curX - s.startX;
                if (dx < 0) { e.preventDefault(); return; }
                const el = e.currentTarget;
                el.style.transition = 'none';
                el.style.transform = `translateX(${dx}px)`;
                el.style.opacity = Math.max(1 - dx / 300, 0.4);
              }}
              onTouchEnd={(e) => {
                const s = swipeState.current.get(toast.id);
                if (!s) return;
                const dx = s.curX - s.startX;
                swipeState.current.delete(toast.id);
                const el = e.currentTarget;
                if (dx > SWIPE_THRESHOLD) {
                  dismissToast(toast.id);
                } else {
                  el.style.transition = 'all 0.3s ease-in-out';
                  el.style.transform = '';
                  el.style.opacity = '';
                }
              }}
              className={`relative rounded-xl border ${config.bg} translate-x-0 touch-action-pan-y ${
                toast.exiting
                  ? 'translate-x-8 opacity-0 transition-all duration-300 ease-in-out'
                  : 'animate-toast-in origin-top-right'
              }`}
              role="alert"
            >
              {/* Content */}
              <div className="flex items-start gap-3 p-4 pb-3">
                {/* Accent bar */}
                <div className={`w-1 h-10 rounded-full shrink-0 mt-0.5 ${config.accent}`} />

                {/* Icon */}
                <div className="shrink-0 mt-0.5">{config.icon}</div>

                {/* Message */}
                <p className="flex-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {toast.message}
                </p>

                {/* Close button */}
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="shrink-0 p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                  aria-label="إغلاق"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Progress bar */}
              {!toast.exiting && (
                <div className="h-0.5 w-full rounded-b-xl overflow-hidden bg-slate-200/50 dark:bg-slate-700/50">
                  <div
                    className={`h-full rounded-full ${config.accent} animate-toast-progress origin-right`}
                    style={{ animationDuration: `${toast.duration || 4000}ms` }}
                  />
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
