import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastProps {
  toast: ToastMessage;
  onClose: (id: string) => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(toast.id);
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast.id, onClose]);

  const icons = {
    success: <CheckCircle size={20} className="text-green-500" />,
    error: <AlertCircle size={20} className="text-red-500" />,
    info: <Info size={20} className="text-blue-500" />
  };

  const bgColors = {
    success: 'bg-white dark:bg-slate-800 border-green-200 dark:border-green-900',
    error: 'bg-white dark:bg-slate-800 border-red-200 dark:border-red-900',
    info: 'bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-900'
  };

  return (
    <div className={`flex items-center gap-3 p-4 mb-3 rounded-lg border shadow-lg animate-in slide-in-from-right-full transition-all max-w-sm w-full pointer-events-auto ${bgColors[toast.type]}`}>
      <div className="shrink-0">{icons[toast.type]}</div>
      <p className="text-sm font-medium text-slate-800 dark:text-slate-200 flex-1">{toast.message}</p>
      <button onClick={() => onClose(toast.id)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
        <X size={16} />
      </button>
    </div>
  );
};
