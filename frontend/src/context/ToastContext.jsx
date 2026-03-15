import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, XCircle, Info, AlertCircle, X } from 'lucide-react';

const ToastContext = createContext(null);

const icons = { success: CheckCircle, error: XCircle, info: Info, warning: AlertCircle };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 4500);
  }, []);

  const remove = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const success = useCallback((msg) => add(msg, 'success'), [add]);
  const error = useCallback((msg) => add(msg, 'error'), [add]);
  const info = useCallback((msg) => add(msg, 'info'), [add]);
  const warning = useCallback((msg) => add(msg, 'warning'), [add]);

  return (
    <ToastContext.Provider value={{ toast: { success, error, info, warning } }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
        aria-live="polite"
      >
        <div className="pointer-events-auto flex flex-col gap-2">
          {toasts.map(({ id, message, type }) => {
            const Icon = icons[type];
            const styles = {
              success: 'bg-emerald-500/95 border-emerald-400/50 text-white',
              error: 'bg-red-500/95 border-red-400/50 text-white',
              warning: 'bg-amber-500/95 border-amber-400/50 text-slate-900',
              info: 'bg-primary-500/95 border-primary-400/50 text-white',
            };
            return (
              <div
                key={id}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg ${styles[type]}`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <p className="text-sm font-medium flex-1">{message}</p>
                <button
                  type="button"
                  onClick={() => remove(id)}
                  className="p-1 rounded hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-white/50"
                  aria-label="Dismiss"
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
  if (!ctx) return { toast: { success: () => {}, error: () => {}, info: () => {}, warning: () => {} } };
  return ctx;
}
