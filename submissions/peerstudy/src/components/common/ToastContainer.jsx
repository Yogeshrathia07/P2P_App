import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export default function ToastContainer() {
  const { toasts, removeToast } = useApp();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        let bg = 'bg-stone-900 text-chiffon-100 border border-stone-800';
        let iconColor = 'text-chiffon-300';
        let Icon = Info;

        if (toast.type === 'success') {
          bg = 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-lg';
          Icon = CheckCircle2;
          iconColor = 'text-emerald-200';
        } else if (toast.type === 'error') {
          bg = 'bg-gradient-to-r from-milano-600 to-rose-700 text-white shadow-milano';
          Icon = AlertCircle;
          iconColor = 'text-chiffon-200';
        } else if (toast.type === 'warning') {
          bg = 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-lg';
          Icon = AlertTriangle;
          iconColor = 'text-chiffon-200';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-xl transition-all transform translate-y-0 opacity-100 ${bg}`}
          >
            <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 text-sm font-semibold leading-snug">
              {toast.message}
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
