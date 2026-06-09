import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAuthRedirect } from '../../hooks/useAuthRedirect';

// ── Mocks ────────────────────────────────────────────────────────

const mockNavigate = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

const mockShowToast = vi.fn();

vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({ showToast: mockShowToast }),
}));

// ── Helpers ──────────────────────────────────────────────────────

function setup() {
  mockNavigate.mockClear();
  mockShowToast.mockClear();
  return renderHook(() => useAuthRedirect());
}

// ── Tests ────────────────────────────────────────────────────────

describe('useAuthRedirect', () => {
  it('returns redirectWithToast function', () => {
    const { result } = setup();
    expect(result.current.redirectWithToast).toBeInstanceOf(Function);
  });

  describe('redirectWithToast', () => {
    it('calls showToast with the given message and type', () => {
      const { result } = setup();
      result.current.redirectWithToast('/somewhere', 'Hello', 'success');

      expect(mockShowToast).toHaveBeenCalledTimes(1);
      expect(mockShowToast).toHaveBeenCalledWith('Hello', 'success');
    });

    it('defaults type to "info" when not provided', () => {
      const { result } = setup();
      result.current.redirectWithToast('/somewhere', 'Info only');

      expect(mockShowToast).toHaveBeenCalledWith('Info only', 'info');
    });

    it('calls navigate with the path and replace option', () => {
      const { result } = setup();
      result.current.redirectWithToast('/dashboard', 'Done', 'success');

      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
    });

    it('calls showToast before navigate', () => {
      const { result } = setup();

      result.current.redirectWithToast('/orders', 'تم', 'warning');

      const showToastCallOrder = mockShowToast.mock.invocationCallOrder[0];
      const navigateCallOrder = mockNavigate.mock.invocationCallOrder[0];

      expect(showToastCallOrder).toBeLessThan(navigateCallOrder);
    });

    it('returns null', () => {
      const { result } = setup();
      const returnValue = result.current.redirectWithToast('/any', 'msg');

      expect(returnValue).toBeNull();
    });
  });
});
