import { X, BellRing } from "lucide-react";

export default function Notification({ message, onClose }) {
  if (!message) return null;

  return (
    <div
      className="pointer-events-none fixed left-3 right-3 sm:left-auto sm:right-6 top-[calc(4.1rem+env(safe-area-inset-top))] lg:top-[4.75rem] z-[9000] flex justify-center sm:justify-end animate-fade-in-up"
      role="status"
      aria-live="polite"
    >
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-[#703ceb]/40 bg-slate-900/95 px-3.5 py-2.5 text-sm font-medium text-white shadow-xl backdrop-blur-md dark:bg-[#1e1a2e]/95 max-w-sm w-full sm:w-auto">
        <BellRing className="h-4 w-4 shrink-0 text-[#a782f7]" aria-hidden="true" />
        <span className="flex-1 leading-snug">{message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss reminder"
            className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
