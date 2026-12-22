import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  calculateCategoryBreakdown,
  calculateMonthlySeries,
  calculateTotals,
  formatINR,
  formatMonthLabel,
  getMonthDateRange,
  getRecentMonths,
  normalizeMonth,
  toAmount,
  type TransactionRecord,
} from "@/lib/calculations";
import { MonthSelector } from "@/components/ui/MonthSelector";
import { SixMonthChart } from "@/components/reports/SixMonthChart";
import { CsvDownloadButton } from "@/components/reports/CsvDownloadButton";

interface ReportsPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const { month: rawMonth } = await searchParams;
  const month = normalizeMonth(rawMonth);
  const recentMonths = getRecentMonths(month, 6);
  const windowStart = getMonthDateRange(recentMonths[0]).start;
  const windowEnd = getMonthDateRange(month).end;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("transactions")
    .select("id, type, title, amount, category, date, description")
    .eq("user_id", user.id)
    .gte("date", windowStart)
    .lte("date", windowEnd)
    .order("date", { ascending: true });

  const allWindowTx: TransactionRecord[] = (data ?? []).map((row) => ({
    ...row,
    amount: toAmount(row.amount),
    description: row.description ?? "",
  }));

  const monthTx = allWindowTx.filter((tx) => tx.date.startsWith(`${month}-`));
  const totals = calculateTotals(monthTx);
  const categoryBreakdown = calculateCategoryBreakdown(monthTx, "expense");
  const sixMonthSeries = calculateMonthlySeries(allWindowTx, month, 6);
  const monthLabel = formatMonthLabel(month);

  return (
    <div className="space-y-8">
      {/* Header + Controls */}
      <div className="flex flex-col gap-4 border-b border-rule pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Analytics · {monthLabel}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Reports
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Monthly totals, category percentages, 6-month trends, and safe CSV
            export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthSelector month={month} />
          <CsvDownloadButton
            month={month}
            rows={monthTx.map((tx) => ({
              date: tx.date,
              title: tx.title,
              type: tx.type,
              category: tx.category,
              amount: tx.amount,
              description: tx.description,
            }))}
          />
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-danger bg-danger-bg px-4 py-3 text-sm text-ink"
        >
          Could not load report data right now. Please refresh and try again.
        </div>
      ) : null}

      {/* Monthly Totals strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[var(--radius-panel)] bg-cobalt p-5 text-white">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/80">
            Net Balance
          </p>
          <p className="tabular-nums-money mt-1.5 font-display text-2xl font-bold">
            {formatINR(totals.balance, { showDecimals: false })}
          </p>
        </div>

        <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Total Income
          </p>
          <p className="tabular-nums-money mt-1.5 font-display text-2xl font-bold text-safe">
            {formatINR(totals.income, { showDecimals: false })}
          </p>
        </div>

        <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Total Expenses
          </p>
          <p className="tabular-nums-money mt-1.5 font-display text-2xl font-bold text-danger">
            {formatINR(totals.expense, { showDecimals: false })}
          </p>
        </div>

        <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Transactions
          </p>
          <p className="tabular-nums-money mt-1.5 font-display text-2xl font-bold text-ink">
            {monthTx.length}
          </p>
        </div>
      </div>

      {/* 6-month Income vs Expense chart */}
      <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5 sm:p-6">
        <div className="mb-4 border-b border-rule pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Trend Window
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-ink">
            6-month income vs. expenses
          </h2>
        </div>

        <SixMonthChart data={sixMonthSeries} />
      </section>

      {/* Category breakdown table */}
      <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory">
        <div className="border-b border-rule px-5 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Breakdown · {monthLabel}
          </p>
          <h2 className="mt-0.5 font-display text-lg font-bold text-ink">
            Expenses by category
          </h2>
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-ink-muted">
            No expenses recorded for {monthLabel}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-rule-strong bg-ivory-muted text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                <tr>
                  <th scope="col" className="px-5 py-3">Category</th>
                  <th scope="col" className="px-5 py-3">Share</th>
                  <th scope="col" className="px-5 py-3 text-right">Percent</th>
                  <th scope="col" className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {categoryBreakdown.map((item) => (
                  <tr key={item.category}>
                    <td className="px-5 py-3 font-medium text-ink">
                      {item.category}
                    </td>
                    <td className="min-w-32 px-5 py-3">
                      <div className="h-2 w-full bg-ivory-muted">
                        <div
                          className="h-2 bg-cobalt"
                          style={{
                            width: `${Math.min(Math.max(item.percentage, 0), 100)}%`,
                          }}
                        />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-ink-muted tabular-nums-money">
                      {item.percentage.toFixed(1)}%
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-danger tabular-nums-money">
                      {formatINR(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-rule-strong bg-ivory-muted text-sm font-bold">
                <tr>
                  <td className="px-5 py-3 text-ink" colSpan={2}>
                    Total Expenses
                  </td>
                  <td className="px-5 py-3 text-right text-ink tabular-nums-money">
                    100.0%
                  </td>
                  <td className="px-5 py-3 text-right text-danger tabular-nums-money">
                    {formatINR(totals.expense)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
