import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 5500),
    info: (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((item) => {
          const iconMap = {
            success: <CheckCircle2 size={18} className="text-success flex-shrink-0 mt-1" />,
            error: <AlertCircle size={18} className="text-danger flex-shrink-0 mt-1" />,
            info: <Info size={18} className="text-primary flex-shrink-0 mt-1" />,
          };
          return (
            <div key={item.id} className="its-toast" role="alert">
              {iconMap[item.type] || iconMap.info}
              <div className="flex-grow-1 small text-dark">{item.message}</div>
              <button
                type="button"
                className="btn-close btn-sm"
                aria-label="Close notification"
                onClick={() => removeToast(item.id)}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider.');
  }
  return ctx;
}
