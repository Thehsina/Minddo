import { X, CheckCircle2 } from "lucide-react";

export default function Notification({ message, onClose }) {
  if (!message) return null;

  return (
    <div
      className="pointer-events-none fixed left-3 right-3 sm:left-auto sm:right-5 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-5 z-[9000] flex justify-center sm:justify-end animate-fade-in-up"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-slate-900/95 px-4 py-2.5 text-sm font-medium text-white shadow-xl backdrop-blur-md dark:bg-[#1e1930]/95 max-w-sm">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
        <span className="leading-snug">{message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss notification"
            className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
