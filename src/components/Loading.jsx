import { LoaderCircle } from 'lucide-react';

export function Spinner({ size = 20 }) {
  return <LoaderCircle size={size} strokeWidth={2.5} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" />;
}

export function LoadingStatus({ children, className = '' }) {
  return <p role="status" className={`flex items-center gap-2 text-sm text-slate-600 ${className}`}>
    <Spinner />{children}
  </p>;
}

export function BusyButton({ busy, busyLabel, spinnerSize, disabled, children, className = '', type = 'button', ...props }) {
  return <button {...props} type={type} disabled={busy || disabled} aria-busy={busy || undefined}
    className={`inline-flex items-center justify-center gap-2 disabled:opacity-60 ${className}`}>
    {busy && <Spinner size={spinnerSize} />}{busy ? busyLabel ?? children : children}
  </button>;
}
