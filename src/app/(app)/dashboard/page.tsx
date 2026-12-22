import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  calculateBudgetSummary,
  calculateCategoryBreakdown,
  calculateDailySpending,
  calculateTotals,
  formatDateIST,
  formatINR,
  formatMonthLabel,
  getHighestSpendingCategory,
  getMonthDateRange,
  normalizeMonth,
  toAmount,
  type TransactionRecord,
} from "@/lib/calculations";
import { MonthSelector } from "@/components/ui/MonthSelector";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";

interface DashboardPageProps {
  searchParams: Promise<{ month?: string }>;
}

const STATUS_META = {
  safe: {
    label: "Safe",
    badgeClass: "bg-safe-bg text-safe border-safe",
    barClass: "bg-safe",
  },
  warning: {
    label: "Warning",
    badgeClass: "bg-warn-bg text-warn border-warn",
    barClass: "bg-warn",
  },
  exceeded: {
    label: "Exceeded",
    badgeClass: "bg-danger-bg text-danger border-danger",
    barClass: "bg-danger",
  },
  unset: {
    label: "Not set",
    badgeClass: "bg-ivory text-ink-muted border-rule-strong",
    barClass: "bg-ink-muted",
  },
} as const;

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const { month: rawMonth } = await searchParams;
  const month = normalizeMonth(rawMonth);
  const { start, end } = getMonthDateRange(month);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [txResult, budgetResult] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, type, title, amount, category, date, description, created_at")
      .eq("user_id", user.id)
      .gte("date", start)
      .lte("date", end)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("budgets")
      .select("amount")
      .eq("user_id", user.id)
      .eq("month", month)
      .maybeSingle(),
  ]);

  const loadError = txResult.error || budgetResult.error;
  const transactions: TransactionRecord[] = (txResult.data ?? []).map((row) => ({
    ...row,
    amount: toAmount(row.amount),
    description: row.description ?? "",
  }));

  const totals = calculateTotals(transactions);
  const topCategory = getHighestSpendingCategory(transactions);
  const categoryBreakdown = calculateCategoryBreakdown(transactions, "expense");
  const dailySpending = calculateDailySpending(transactions, month);
  const budgetSummary = calculateBudgetSummary(
    budgetResult.data?.amount ?? null,
    totals.expense
  );
  const recentFive = transactions.slice(0, 5);
  const statusInfo = STATUS_META[budgetSummary.status];
  const progressWidth = Math.min(Math.max(budgetSummary.percentage, 0), 100);

  return (
    <div className="space-y-8">
      {/* Header + Month Selector */}
      <div className="flex flex-col gap-4 border-b border-rule pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Overview · {formatMonthLabel(month)}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Dashboard
          </h1>
        </div>

        <MonthSelector month={month} />
      </div>

      {loadError ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-danger bg-danger-bg px-4 py-3 text-sm text-ink"
        >
          Could not load your dashboard data right now. Please refresh and try
          again.
        </div>
      ) : null}

      {/* Asymmetric lead row: Cobalt Available Balance panel + stacked Income/Expenses */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-[var(--radius-panel)] bg-cobalt p-6 text-white sm:p-7 lg:col-span-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">
              Available Balance
            </p>
            <p className="tabular-nums-money mt-3 font-display text-4xl font-bold leading-none tracking-tight sm:text-5xl">
              {formatINR(totals.balance)}
            </p>
            <p className="mt-3 text-xs text-white/80">
              {formatMonthLabel(month)} net flow (income minus expenses)
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-4 text-xs text-white/90">
            <span>
              {transactions.length}{" "}
              {transactions.length === 1 ? "transaction" : "transactions"} this
              month
            </span>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-1.5 font-semibold text-white underline underline-offset-4 hover:opacity-85 focus-visible:outline-white"
            >
              Manage ledger
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Total Income
            </p>
            <p className="tabular-nums-money mt-2 font-display text-2xl font-bold text-safe sm:text-3xl">
              {formatINR(totals.income)}
            </p>
          </div>

          <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Total Expenses
            </p>
            <p className="tabular-nums-money mt-2 font-display text-2xl font-bold text-danger sm:text-3xl">
              {formatINR(totals.expense)}
            </p>
          </div>
        </div>
      </div>

      {/* Second asymmetric row: Budget Progress + Highest Spending Category */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Monthly Budget
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-ink">
                {budgetSummary.status === "unset"
                  ? "No budget set for this month"
                  : `${budgetSummary.percentage}% used`}
              </h2>
            </div>

            <span
              className={`rounded-[var(--radius-control)] border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${statusInfo.badgeClass}`}
            >
              {statusInfo.label}
            </span>
          </div>

          {budgetSummary.status === "unset" ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4">
              <p className="text-sm text-ink-muted">
                Set a spending target for {formatMonthLabel(month)} to track
                safe, warning, and exceeded alerts.
              </p>
              <Link
                href={`/budget?month=${month}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-ink bg-acid px-4 py-1.5 text-xs font-semibold text-ink hover:bg-acid-hover"
              >
                Set budget
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div
                className="h-3 w-full overflow-hidden rounded-[var(--radius-control)] bg-ivory border border-rule"
                role="progressbar"
                aria-valuenow={Math.round(budgetSummary.percentage)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Monthly budget progress"
              >
                <div
                  className={`h-full transition-all duration-300 ${statusInfo.barClass}`}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="tabular-nums-money text-ink-muted">
                  Spent{" "}
                  <strong className="text-ink">
                    {formatINR(budgetSummary.spent)}
                  </strong>{" "}
                  of{" "}
                  <strong className="text-ink">
                    {formatINR(budgetSummary.budget)}
                  </strong>
                </span>
                <span
                  className={`tabular-nums-money font-semibold ${
                    budgetSummary.remaining < 0 ? "text-danger" : "text-ink"
                  }`}
                >
                  {budgetSummary.remaining < 0
                    ? `Over by ${formatINR(Math.abs(budgetSummary.remaining))}`
                    : `${formatINR(budgetSummary.remaining)} remaining`}
                </span>
              </div>

              <div className="border-t border-rule pt-2.5 text-right">
                <Link
                  href={`/budget?month=${month}`}
                  className="text-xs font-semibold text-ink underline underline-offset-4 hover:opacity-75"
                >
                  Adjust budget
                </Link>
              </div>
            </div>
          )}
        </section>

        <section className="flex flex-col justify-between rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5 lg:col-span-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Highest Spending Category
            </p>
            {topCategory ? (
              <>
                <p className="mt-2 font-display text-2xl font-bold text-ink">
                  {topCategory.category}
                </p>
                <p className="tabular-nums-money mt-1 text-sm text-ink-muted">
                  <span className="font-semibold text-danger">
                    {formatINR(topCategory.total)}
                  </span>{" "}
                  · {topCategory.percentage}% of monthly expenses
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-ink-muted">
                No expenses recorded for {formatMonthLabel(month)}.
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-rule pt-3">
            <Link
              href={`/reports?month=${month}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline underline-offset-4 hover:opacity-75"
            >
              View full category report
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      {/* Recharts: Daily Spending + Category Breakdown */}
      <DashboardCharts
        categoryBreakdown={categoryBreakdown}
        dailySpending={dailySpending}
      />

      {/* 5 Recent Transactions */}
      <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Activity
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-ink">
              Recent transactions
            </h2>
          </div>

          <Link
            href="/transactions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline underline-offset-4 hover:opacity-75"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {recentFive.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-ink-muted">
              No transactions in {formatMonthLabel(month)} yet.
            </p>
            <Link
              href="/transactions"
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-4 py-2 text-xs font-semibold text-ink hover:bg-acid-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add transaction
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-rule">
            {recentFive.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-4 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {tx.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {tx.category} · {formatDateIST(tx.date)}
                  </p>
                </div>
                <p
                  className={`shrink-0 text-sm font-semibold tabular-nums-money ${
                    tx.type === "income" ? "text-safe" : "text-danger"
                  }`}
                >
                  {tx.type === "income" ? "+" : "−"}
                  {formatINR(tx.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
