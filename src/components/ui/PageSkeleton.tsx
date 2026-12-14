/** Placeholder shown while a lazy page loads: the rough shape of a page (title, a few cards) instead of one line of text. */
export default function PageSkeleton() {
  return (
    <div role="status" aria-live="polite" className="animate-pulse space-y-5" aria-busy="true">
      <span className="sr-only">Đang tải trang…</span>
      <div className="space-y-2.5">
        <div className="h-7 w-56 rounded-xl bg-slate-200 dark:bg-slate-700/60" />
        <div className="h-3.5 w-80 max-w-full rounded-lg bg-slate-200/70 dark:bg-slate-700/40" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl border border-line bg-card" />
        ))}
      </div>
      <div className="h-40 rounded-2xl border border-line bg-card" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="h-32 rounded-2xl border border-line bg-card" />
        <div className="h-32 rounded-2xl border border-line bg-card" />
      </div>
    </div>
  )
}
