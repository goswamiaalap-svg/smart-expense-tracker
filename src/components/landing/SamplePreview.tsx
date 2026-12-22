import { formatINR } from "@/lib/calculations";

const SAMPLE_BARS = [
  { label: "01", pct: 28 },
  { label: "05", pct: 74 },
  { label: "10", pct: 42 },
  { label: "15", pct: 61 },
  { label: "20", pct: 88 },
  { label: "25", pct: 35 },
  { label: "30", pct: 52 },
];

const SAMPLE_CATEGORIES = [
  { name: "Rent & Housing", amount: 12000, pct: 52 },
  { name: "Food & Dining", amount: 6400, pct: 28 },
  { name: "Transport", amount: 4600, pct: 20 },
];

export function SamplePreview() {
  return (
    <div
      aria-label="Sample dashboard preview"
      className="rounded-[var(--radius-panel)] border border-rule-strong bg-ivory p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-rule pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full bg-acid ring-1 ring-ink"
            aria-hidden="true"
          />
          <span className="truncate font-display text-xs font-semibold uppercase tracking-[0.12em] text-ink">
            Preview — Dec 2026
          </span>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-[var(--radius-control)] border border-ink bg-acid px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
          Sample Data
        </span>
      </div>

      {/* Asymmetric lead cobalt balance block */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="rounded-[var(--radius-panel)] bg-cobalt p-5 text-white sm:col-span-7">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-white/80">
            Available Balance
          </p>
          <p className="tabular-nums-money mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {formatINR(29500, { showDecimals: false })}
          </p>
          <div className="mt-5 flex items-center justify-between border-t border-white/20 pt-3 text-xs text-white/85">
            <span>Budget used</span>
            <span className="tabular-nums-money font-semibold">77% · Safe</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:col-span-5 sm:grid-cols-1">
          <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
              Income
            </p>
            <p className="tabular-nums-money mt-1 font-display text-xl font-semibold text-safe">
              {formatINR(52500, { showDecimals: false })}
            </p>
          </div>
          <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
              Expenses
            </p>
            <p className="tabular-nums-money mt-1 font-display text-xl font-semibold text-danger">
              {formatINR(23000, { showDecimals: false })}
            </p>
          </div>
        </div>
      </div>

      {/* Mini editorial breakdown + bar strip */}
      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-rule pt-4 sm:grid-cols-12">
        <div className="sm:col-span-7">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Top Categories
          </p>
          <ul className="mt-2.5 space-y-2">
            {SAMPLE_CATEGORIES.map((item) => (
              <li key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">{item.name}</span>
                  <span className="tabular-nums-money text-ink-muted">
                    {formatINR(item.amount, { showDecimals: false })} ({item.pct}
                    %)
                  </span>
                </div>
                <div className="h-1.5 w-full bg-ivory-muted">
                  <div
                    className="h-1.5 bg-ink"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-between sm:col-span-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Daily Rhythm
          </p>
          <div
            className="mt-3 flex h-20 items-end justify-between gap-1.5 border-b border-ink pb-1"
            aria-hidden="true"
          >
            {SAMPLE_BARS.map((bar) => (
              <div
                key={bar.label}
                className="flex flex-1 flex-col items-center justify-end gap-1 h-full"
              >
                <div
                  className={`w-full ${bar.pct > 75 ? "bg-cobalt" : "bg-ink"}`}
                  style={{ height: `${bar.pct}%` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-ink-muted tabular-nums-money">
            <span>01</span>
            <span>15</span>
            <span>30</span>
          </div>
        </div>
      </div>

      <p className="mt-4 border-t border-rule pt-2.5 text-[11px] text-ink-muted">
        Illustrative figures shown above. Sign in to view your real Supabase
        records.
      </p>
    </div>
  );
}
