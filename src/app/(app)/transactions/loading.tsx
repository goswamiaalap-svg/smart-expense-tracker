export default function TransactionsLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading transactions">
      <div className="flex items-end justify-between border-b border-rule pb-6">
        <div className="space-y-2">
          <div className="h-3 w-16 bg-ivory-muted" />
          <div className="h-9 w-48 bg-ivory-muted" />
        </div>
        <div className="h-11 w-40 bg-ivory-muted" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-20 rounded-[var(--radius-panel)] bg-ivory-muted" />
        ))}
      </div>

      <div className="h-28 rounded-[var(--radius-panel)] bg-ivory-muted" />
      <div className="h-64 rounded-[var(--radius-panel)] bg-ivory-muted" />
    </div>
  );
}
