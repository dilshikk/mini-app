import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export type ToastKind = 'success' | 'info' | 'error';
type Toast = { id: number; kind: ToastKind; text: string };
type ShowToast = (text: string, kind?: ToastKind) => void;

const ToastContext = createContext<ShowToast | null>(null);
const DURATION_MS = 1800;

const ICONS = {
  success: <CheckCircle2 className="h-5 w-5 shrink-0 text-leaf" />,
  info: <Info className="h-5 w-5 shrink-0 text-cocoa-700" />,
  error: <AlertCircle className="h-5 w-5 shrink-0 text-rust" />,
} satisfies Record<ToastKind, ReactNode>;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const show = useCallback<ShowToast>((text, kind = 'success') => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), kind, text });
    timer.current = setTimeout(() => setToast(null), DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-3 z-50 flex max-w-[90vw] -translate-x-1/2 animate-toastIn items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-cocoa shadow-pop"
        >
          {ICONS[toast.kind]}
          {toast.text}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
