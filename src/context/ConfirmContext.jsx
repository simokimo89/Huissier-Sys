import { createContext, useContext, useState, useCallback, useRef } from 'react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmText: 'تأكيد',
    cancelText: 'إلغاء',
    variant: 'danger',
    icon: null,
  });
  const resolveRef = useRef(null);

  const showConfirm = useCallback((options) => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setConfirmState({
        open: true,
        title: options.title || 'تأكيد الإجراء',
        message: options.message || '',
        confirmText: options.confirmText || 'تأكيد',
        cancelText: options.cancelText || 'إلغاء',
        variant: options.variant || 'danger',
        icon: options.icon || null,
      });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    setConfirmState(prev => ({ ...prev, open: false }));
    if (resolveRef.current) {
      resolveRef.current(true);
      resolveRef.current = null;
    }
  }, []);

  const handleCancel = useCallback(() => {
    setConfirmState(prev => ({ ...prev, open: false }));
    if (resolveRef.current) {
      resolveRef.current(false);
      resolveRef.current = null;
    }
  }, []);

  // Allow dismissing by clicking backdrop (same as cancel)
  const handleBackdrop = useCallback(() => {
    handleCancel();
  }, [handleCancel]);

  return (
    <ConfirmContext.Provider value={{ showConfirm, confirmState, handleConfirm, handleCancel, handleBackdrop }}>
      {children}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return context;
}
