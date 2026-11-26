import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import "../styles/dashboard.css";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="alumsync-app alumsync-toast-host">
        <div className="fixed top-4 left-3 right-3 sm:top-auto sm:left-auto sm:bottom-5 sm:right-5 z-[9999] flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
          {toasts.map((toast) => {
            const styles =
              toast.type === "success"
                ? "bg-emerald-950 text-emerald-50 border-emerald-700"
                : toast.type === "error"
                  ? "bg-rose-950 text-rose-50 border-rose-700"
                  : "bg-slate-900 text-slate-50 border-slate-700";

            const Icon =
              toast.type === "success" ? CheckCircle2 : toast.type === "error" ? AlertCircle : Info;

            return (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl text-sm ${styles}`}
              >
                <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="flex-1 leading-snug">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="opacity-70 hover:opacity-100 bg-transparent border-0 text-current p-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
