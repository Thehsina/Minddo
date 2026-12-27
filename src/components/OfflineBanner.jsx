import { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";

export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [showBackOnline, setShowBackOnline] = useState(false);

  useEffect(() => {
    let timer = null;

    const handleOnline = () => {
      setIsOnline(true);
      setShowBackOnline(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setShowBackOnline(false), 3500);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowBackOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (isOnline && !showBackOnline) return null;

  return (
    <div
      className="w-full shrink-0 px-3 pt-1.5 sm:px-4 z-40"
      role="status"
      aria-live="polite"
    >
      <div
        className={`mx-auto flex max-w-5xl items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-2xs ${
          isOnline
            ? "border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-200"
            : "border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/70 dark:text-amber-200"
        }`}
      >
        {isOnline ? (
          <>
            <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Back online · Synced with Minddo</span>
          </>
        ) : (
          <>
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>You&apos;re offline · Viewing cached data &amp; demo mode</span>
          </>
        )}
      </div>
    </div>
  );
}
