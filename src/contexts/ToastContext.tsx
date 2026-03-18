'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
} from 'react';
import { SavedResult } from './SavedItemsContext';

interface ToastState {
  id: string;
  type: 'save' | 'unsave' | 'error' | 'success';
  result?: SavedResult;
  onUndo?: () => void;
  message?: string;
  shouldExit?: boolean;
}

interface ToastContextType {
  showToast: (
    type: 'save' | 'unsave',
    result: SavedResult,
    onUndo?: () => void,
  ) => void;
  showErrorToast: (message: string) => void;
  showSuccessToast: (message: string) => void;
  toasts: ToastState[];
  removeToast: (id: string) => void;
  forceExitToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastState[]>([]);
  const pendingToastRef = useRef<{
    type: 'save' | 'unsave';
    result: SavedResult;
    onUndo?: () => void;
  } | null>(null);
  const pendingMessageRef = useRef<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => {
      const filtered = prev.filter((t) => t.id !== id);
      if (filtered.length === 0) {
        if (pendingMessageRef.current) {
          const pending = pendingMessageRef.current;
          pendingMessageRef.current = null;
          const newId = `${pending.type}-${Date.now()}-${Math.random()}`;
          return [{ id: newId, type: pending.type, message: pending.message }];
        }
        if (pendingToastRef.current) {
          const pending = pendingToastRef.current;
          pendingToastRef.current = null;
          const newId = `${pending.type}-${Date.now()}-${Math.random()}`;
          return [
            {
              id: newId,
              type: pending.type,
              result: pending.result,
              onUndo: pending.onUndo,
            },
          ];
        }
      }
      return filtered;
    });
  }, []);

  const forceExitToast = useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, shouldExit: true } : t)),
    );
  }, []);

  const showToast = useCallback(
    (type: 'save' | 'unsave', result: SavedResult, onUndo?: () => void) => {
      setToasts((prev) => {
        if (prev.length > 0) {
          const updated = prev.map((t) => ({ ...t, shouldExit: true }));
          pendingToastRef.current = { type, result, onUndo };
          return updated;
        }
        const id = `${type}-${Date.now()}-${Math.random()}`;
        return [{ id, type, result, onUndo }];
      });
    },
    [],
  );

  const showErrorToast = useCallback((message: string) => {
    setToasts((prev) => {
      if (prev.length > 0) {
        const updated = prev.map((t) => ({ ...t, shouldExit: true }));
        pendingMessageRef.current = { type: 'error', message };
        return updated;
      }
      const id = `error-${Date.now()}-${Math.random()}`;
      return [{ id, type: 'error', message }];
    });
  }, []);

  const showSuccessToast = useCallback((message: string) => {
    setToasts((prev) => {
      if (prev.length > 0) {
        const updated = prev.map((t) => ({ ...t, shouldExit: true }));
        pendingMessageRef.current = { type: 'success', message };
        return updated;
      }
      const id = `success-${Date.now()}-${Math.random()}`;
      return [{ id, type: 'success', message }];
    });
  }, []);

  return (
    <ToastContext.Provider
      value={{
        showToast,
        showErrorToast,
        showSuccessToast,
        toasts,
        removeToast,
        forceExitToast,
      }}
    >
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
