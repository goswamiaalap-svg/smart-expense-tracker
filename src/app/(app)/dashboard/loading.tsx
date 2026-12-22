export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard">
      <div className="flex items-end justify-between border-b border-rule pb-6">
        <div className="space-y-2">
          <div className="h-3 w-28 bg-ivory-muted" />
          <div className="h-9 w-44 bg-ivory-muted" />
        </div>
        <div className="h-10 w-52 bg-ivory-muted" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-44 rounded-[var(--radius-panel)] bg-ivory-muted lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <div className="h-20 rounded-[var(--radius-panel)] bg-ivory-muted" />
          <div className="h-20 rounded-[var(--radius-panel)] bg-ivory-muted" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-72 rounded-[var(--radius-panel)] bg-ivory-muted lg:col-span-7" />
        <div className="h-72 rounded-[var(--radius-panel)] bg-ivory-muted lg:col-span-5" />
      </div>
    </div>
  );
}
