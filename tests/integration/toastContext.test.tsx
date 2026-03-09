import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ToastProvider, useToast } from '@/contexts/ToastContext';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <ToastProvider>{children}</ToastProvider>
);

describe('ToastContext', () => {
  it('adds error toast and removes it', () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => {
      result.current.showErrorToast('Failed');
    });
    expect(result.current.toasts).toHaveLength(1);
    expect(result.current.toasts[0].type).toBe('error');
    const id = result.current.toasts[0].id;
    act(() => {
      result.current.removeToast(id);
    });
    expect(result.current.toasts).toHaveLength(0);
  });

  it('queues toast when one is already visible', () => {
    const { result } = renderHook(() => useToast(), { wrapper });
    act(() => {
      result.current.showErrorToast('First');
      result.current.showErrorToast('Second');
    });
    expect(result.current.toasts[0].shouldExit).toBe(true);
    const id = result.current.toasts[0].id;
    act(() => {
      result.current.removeToast(id);
    });
    expect(result.current.toasts[0].message).toBe('Second');
  });
});
