import { X } from "lucide-react";
import type { ToastItem } from "@/types";

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast ${
            toast.kind === "ok"
              ? "toast-ok"
              : toast.kind === "danger"
                ? "toast-danger"
                : ""
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            className="ghost"
            style={{ padding: "0.2rem" }}
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
