import { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

/**
 * Lightweight pull-to-refresh wrapper for mobile scrollable areas.
 */
export default function PullToRefresh({ onRefresh, children, className = "" }) {
  const containerRef = useRef(null);
  const startYRef = useRef(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const THRESHOLD = 64;

  const handleTouchStart = (e) => {
    if (refreshing || !e.touches || e.touches.length !== 1) return;
    const el = containerRef.current;
    if (el && el.scrollTop <= 0) {
      startYRef.current = e.touches[0].clientY;
    } else {
      startYRef.current = null;
    }
  };

  const handleTouchMove = (e) => {
    if (startYRef.current === null || refreshing || !e.touches) return;
    const dy = e.touches[0].clientY - startYRef.current;
    if (dy > 0) {
      setPullDistance(Math.min(90, dy * 0.48));
    } else {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = async () => {
    if (startYRef.current === null) return;
    startYRef.current = null;
    if (pullDistance >= THRESHOLD && onRefresh) {
      setRefreshing(true);
      setPullDistance(48);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative ${className}`}
    >
      {(pullDistance > 8 || refreshing) && (
        <div
          className="flex items-center justify-center overflow-hidden transition-all duration-150"
          style={{ height: `${pullDistance}px` }}
          aria-live="polite"
        >
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#703ceb] shadow-sm dark:border-slate-700 dark:bg-[#1a1a1f] dark:text-[#b794ff]">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>
              {refreshing
                ? "Refreshing..."
                : pullDistance >= THRESHOLD
                ? "Release to refresh"
                : "Pull to refresh"}
            </span>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
