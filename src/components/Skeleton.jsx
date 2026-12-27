export function SkeletonBlock({ className = "" }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex h-full w-full flex-col gap-3 p-1" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5 w-1/2">
          <SkeletonBlock className="h-6 w-3/4" />
          <SkeletonBlock className="h-3.5 w-1/2" />
        </div>
        <SkeletonBlock className="h-8 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-16 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1">
        <SkeletonBlock className="h-48 rounded-2xl" />
        <SkeletonBlock className="h-48 rounded-2xl" />
      </div>
      <SkeletonBlock className="h-20 rounded-2xl" />
    </div>
  );
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2.5 py-2" aria-busy="true" aria-label="Loading list">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-slate-200/60 bg-slate-50/60 p-3 dark:border-slate-800/60 dark:bg-[#1a1a1e]/60"
        >
          <SkeletonBlock className="h-5 w-5 rounded-full shrink-0" />
          <div className="flex-1 space-y-1.5">
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-3 w-1/3" />
          </div>
          <SkeletonBlock className="h-5 w-14 rounded-lg shrink-0" />
        </div>
      ))}
    </div>
  );
}
