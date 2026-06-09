import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';

export function useAuthRedirect() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  /**
   * Show a toast notification and navigate to a path.
   * Can be used both in event handlers and as a render-phase return value:
   *
   *   // Handler phase
   *   redirectWithToast('/dashboard', 'تم بنجاح', 'success');
   *
   *   // Render phase
   *   if (!allowed) return redirectWithToast('/', 'ممنوع', 'warning');
   */
  const redirectWithToast = (to, message, type = 'info') => {
    showToast(message, type);
    navigate(to, { replace: true });
    return null;
  };

  return { redirectWithToast };
}
