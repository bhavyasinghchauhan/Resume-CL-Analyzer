'use client';

import { useEffect } from 'react';

interface ToastProps {
  message: string;
  kind?: 'error' | 'info' | 'success';
  onClose: () => void;
  durationMs?: number;
}

export default function Toast({ message, kind = 'error', onClose, durationMs = 5000 }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, durationMs);
    return () => clearTimeout(t);
  }, [onClose, durationMs]);

  const color =
    kind === 'error'
      ? 'bg-red-600'
      : kind === 'success'
      ? 'bg-emerald-600'
      : 'bg-slate-800';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-fade-in fixed bottom-6 right-6 z-50 max-w-sm rounded-lg ${color} px-4 py-3 text-sm text-white shadow-lg`}
    >
      <div className="flex items-start gap-3">
        <span className="flex-1">{message}</span>
        <button
          onClick={onClose}
          aria-label="Dismiss notification"
          className="text-white/80 hover:text-white"
        >
          ×
        </button>
      </div>
    </div>
  );
}
