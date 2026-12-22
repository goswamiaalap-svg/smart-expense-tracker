import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  calculateTotals,
  formatMonthLabel,
  getMonthDateRange,
  normalizeMonth,
  toAmount,
  type TransactionRecord,
} from "@/lib/calculations";
import { MonthSelector } from "@/components/ui/MonthSelector";
import { BudgetClient } from "@/components/budget/BudgetClient";

interface BudgetPageProps {
  searchParams: Promise<{ month?: string }>;
}

export default async function BudgetPage({ searchParams }: BudgetPageProps) {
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

  const [budgetResult, txResult] = await Promise.all([
    supabase
      .from("budgets")
      .select("amount")
      .eq("user_id", user.id)
      .eq("month", month)
      .maybeSingle(),
    supabase
      .from("transactions")
      .select("id, type, title, amount, category, date")
      .eq("user_id", user.id)
      .gte("date", start)
      .lte("date", end),
  ]);

  const loadError =
    budgetResult.error || txResult.error
      ? "Could not load budget data right now. Please refresh and try again."
      : undefined;

  const transactions: TransactionRecord[] = (txResult.data ?? []).map((row) => ({
    ...row,
    amount: toAmount(row.amount),
  }));

  const totals = calculateTotals(transactions);
  const initialBudget = budgetResult.data?.amount != null
    ? toAmount(budgetResult.data.amount)
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-rule pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Planning · {formatMonthLabel(month)}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Budget
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Track your monthly spending target and remaining allowance.
          </p>
        </div>

        <MonthSelector month={month} />
      </div>

      <BudgetClient
        key={`${month}-${initialBudget ?? "unset"}`}
        month={month}
        initialBudget={initialBudget}
        spent={totals.expense}
        loadError={loadError}
      />
    </div>
  );
}
