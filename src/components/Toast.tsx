import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Zap, X } from 'lucide-react';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'loading' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

interface ToastProviderContextType {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

let toastCounter = 0;
let toastContext: ToastProviderContextType | null = null;

export function createToast(toast: Omit<Toast, 'id'>): string {
  const id = `toast-${++toastCounter}`;
  if (toastContext) {
    toastContext.addToast(toast);
  }
  return id;
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (toast: Omit<Toast, 'id'>) => {
    const id = `toast-${++toastCounter}`;
    const newToast: Toast = {
      id,
      ...toast,
      duration: toast.duration || 4000,
    };

    setToasts((prev) => [...prev, newToast]);

    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => removeToast(id), newToast.duration);
    }

    return id;
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return { toasts, addToast, removeToast };
}

interface ToastItemProps {
  toast: Toast;
  onRemove: () => void;
}

function ToastItem({ toast, onRemove }: ToastItemProps) {
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(onRemove, toast.duration);
      return () => clearTimeout(timer);
    }
  }, [toast.duration, onRemove]);

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-green-400" />,
    error: <AlertCircle className="w-5 h-5 text-red-400" />,
    loading: <Zap className="w-5 h-5 text-purple-400 animate-pulse" />,
    info: <Zap className="w-5 h-5 text-blue-400" />,
  };

  const bgColors = {
    success: 'bg-green-500/10 border-green-500/30',
    error: 'bg-red-500/10 border-red-500/30',
    loading: 'bg-purple-500/10 border-purple-500/30',
    info: 'bg-blue-500/10 border-blue-500/30',
  };

  const textColors = {
    success: 'text-green-300',
    error: 'text-red-300',
    loading: 'text-purple-300',
    info: 'text-blue-300',
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 400, y: -20 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: 400, y: -20 }}
      className={`
        rounded-lg border p-4 flex items-start gap-3 backdrop-blur-sm
        ${bgColors[toast.type]} ${textColors[toast.type]}
      `}
    >
      {icons[toast.type]}
      <div className="flex-1">
        <div className="font-medium">{toast.title}</div>
        {toast.message && <div className="text-sm opacity-90 mt-1">{toast.message}</div>}
      </div>
      <button
        onClick={onRemove}
        className="flex-shrink-0 text-current opacity-50 hover:opacity-100 transition-opacity"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  return (
    <div className="fixed top-4 right-4 z-50 w-full max-w-sm space-y-3 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onRemove={() => onRemove(toast.id)} />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
