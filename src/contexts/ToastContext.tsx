"use client";

import { createContext, useContext, useState, useCallback, useRef } from "react";
import { SavedResult } from "./SavedItemsContext";

interface ToastState {
  id: string;
  type: "save" | "unsave";
  result: SavedResult;
  onUndo?: () => void;
  shouldExit?: boolean;
}

interface ToastContextType {
  showToast: (type: "save" | "unsave", result: SavedResult, onUndo?: () => void) => void;
  toasts: ToastState[];
  removeToast: (id: string) => void;
  forceExitToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastState[]>([]);
  const pendingToastRef = useRef<{ type: "save" | "unsave"; result: SavedResult; onUndo?: () => void } | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => {
      const filtered = prev.filter((t) => t.id !== id);
      // If there's a pending toast and we just removed the last one, show it
      if (filtered.length === 0 && pendingToastRef.current) {
        const pending = pendingToastRef.current;
        pendingToastRef.current = null;
        const newId = `${pending.type}-${Date.now()}-${Math.random()}`;
        return [{ id: newId, type: pending.type, result: pending.result, onUndo: pending.onUndo }];
      }
      return filtered;
    });
  }, []);

  const forceExitToast = useCallback((id: string) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, shouldExit: true } : t)));
  }, []);

  const showToast = useCallback(
    (type: "save" | "unsave", result: SavedResult, onUndo?: () => void) => {
      setToasts((prev) => {
        if (prev.length > 0) {
          // Mark existing toast(s) for exit
          const updated = prev.map((t) => ({ ...t, shouldExit: true }));
          // Store the new toast as pending (overwrites any previous pending)
          pendingToastRef.current = { type, result, onUndo };
          return updated;
        } else {
          // No existing toast, show immediately
          const id = `${type}-${Date.now()}-${Math.random()}`;
          return [{ id, type, result, onUndo }];
        }
      });
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, toasts, removeToast, forceExitToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

