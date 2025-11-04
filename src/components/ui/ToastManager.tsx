"use client";

import { Toast } from "./Toast";
import { useToast } from "../../contexts/ToastContext";

export function ToastManager() {
  const { toasts, removeToast } = useToast();

  return (
    <>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          type={toast.type}
          onUndo={toast.onUndo}
          onClose={() => removeToast(toast.id)}
          shouldExit={toast.shouldExit}
        />
      ))}
    </>
  );
}
