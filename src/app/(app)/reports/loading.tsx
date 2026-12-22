export default function ReportsLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading reports">
      <div className="flex items-end justify-between border-b border-rule pb-6">
        <div className="space-y-2">
          <div className="h-3 w-24 bg-ivory-muted" />
          <div className="h-9 w-36 bg-ivory-muted" />
        </div>
        <div className="h-10 w-64 bg-ivory-muted" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-24 rounded-[var(--radius-panel)] bg-ivory-muted" />
        ))}
      </div>

      <div className="h-80 rounded-[var(--radius-panel)] bg-ivory-muted" />
      <div className="h-56 rounded-[var(--radius-panel)] bg-ivory-muted" />
    </div>
  );
}
