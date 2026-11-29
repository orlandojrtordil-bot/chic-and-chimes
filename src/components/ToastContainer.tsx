import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useBrms } from '../context/BrmsContext';

export const ToastContainer: React.FC = () => {
  const { toasts } = useBrms();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg border ${
            t.type === 'success'
              ? 'bg-white border-[#10B981]/30 text-[#1F1D1D]'
              : t.type === 'error'
              ? 'bg-white border-[#DC2626]/30 text-[#DC2626]'
              : 'bg-white border-[#E9E4E0] text-[#1F1D1D]'
          }`}
        >
          {t.type === 'success' && <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />}
          {t.type === 'error' && <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0" />}
          {t.type === 'info' && <Info className="h-4 w-4 text-[#B94A3B] shrink-0" />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
};
