import React, { useState } from 'react';
import { ShieldAlert, Lock, X } from 'lucide-react';

interface ManagerPinModalProps {
  open: boolean;
  title: string;
  description: string;
  onClose: () => void;
  onVerify: (pin: string) => Promise<boolean>;
}

export const ManagerPinModal: React.FC<ManagerPinModalProps> = ({
  open,
  title,
  description,
  onClose,
  onVerify,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) {
      setError('Enter a valid 4-digit Manager or Owner PIN.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const ok = await onVerify(pin);
      if (ok) {
        setPin('');
        onClose();
      } else {
        setError('Invalid Manager PIN. Authorization denied.');
      }
    } catch (err: any) {
      setError(err?.message || 'PIN verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#E9E4E0]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBE3DF] text-[#B94A3B]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#B94A3B]">
                SUPERVISOR AUTHORIZATION
              </span>
              <h3 className="text-lg font-semibold text-[#1F1D1D]">{title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B6361] hover:bg-[#F3F1EF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-[#6B6361]">{description}</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#1F1D1D] mb-1.5">
              4-Digit Manager / Owner PIN
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B6361]" />
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full rounded-xl bg-[#F3F1EF] pl-10 pr-4 py-2.5 font-mono-code text-base tracking-[0.4em] text-[#1F1D1D] outline-none focus:ring-2 focus:ring-[#B94A3B]/40"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#DC2626]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E9E4E0] px-4 py-2 text-sm font-medium text-[#1F1D1D] hover:bg-[#F3F1EF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#B94A3B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9B3223] disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Authorize Action'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
