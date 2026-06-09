import { useConfirm as useConfirmContext } from '../context/ConfirmContext';

/**
 * A simpler confirm API. Returns a function you call directly:
 *
 *   const confirm = useConfirm();
 *
 *   // Simple
 *   if (!(await confirm('هل أنت متأكد؟'))) return;
 *
 *   // With variant shortcut
 *   if (!(await confirm.danger('هل أنت متأكد من الحذف؟', { confirmText: 'حذف' }))) return;
 *   if (!(await confirm.warning('هل أنت متأكد؟'))) return;
 *   if (!(await confirm.primary('هل تريد المتابعة؟'))) return;
 *
 *   // Full control still available via options
 *   if (!(await confirm('رسالة', { title, confirmText, cancelText, variant, icon }))) return;
 */
export function useConfirm() {
  const { showConfirm } = useConfirmContext();

  const confirm = (message, options = {}) =>
    showConfirm({ message, ...options });

  confirm.danger = (message, options = {}) =>
    showConfirm({ message, variant: 'danger', ...options });

  confirm.warning = (message, options = {}) =>
    showConfirm({ message, variant: 'warning', ...options });

  confirm.primary = (message, options = {}) =>
    showConfirm({ message, variant: 'primary', ...options });

  return confirm;
}
