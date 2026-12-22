import {
  APP_CURRENCY,
  APP_LOCALE,
  APP_TIMEZONE,
  MONTH_PATTERN,
  type TransactionType,
} from "./constants";

export interface TransactionRecord {
  id: string;
  user_id?: string;
  type: TransactionType;
  title: string;
  amount: number | string;
  category: string;
  date: string; // YYYY-MM-DD
  description?: string;
}

export type BudgetStatus = "safe" | "warning" | "exceeded" | "unset";

export interface BudgetSummary {
  budget: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: BudgetStatus;
}

export interface CategoryBreakdownItem {
  category: string;
  total: number;
  percentage: number;
}

export interface DailySpendingPoint {
  date: string; // YYYY-MM-DD
  day: number;
  label: string; // e.g. "01"
  amount: number;
}

export interface MonthlyTotalsPoint {
  month: string; // YYYY-MM
  label: string; // e.g. "Dec 2026"
  income: number;
  expense: number;
}

/** Round to 2 decimal places safely to avoid floating-point drift in money math. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Parse a numeric DB value (string or number) into a finite number. */
export function toAmount(value: number | string): number {
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num)) return 0;
  return roundMoney(num);
}

/** Format a number as Indian Rupees using en-IN grouping (e.g. ₹1,25,000.00). */
export function formatINR(
  value: number | string,
  options?: { showDecimals?: boolean }
): string {
  const amount = toAmount(value);
  const showDecimals = options?.showDecimals ?? true;
  return new Intl.NumberFormat(APP_LOCALE, {
    style: "currency",
    currency: APP_CURRENCY,
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);
}

/** Get today's date string (YYYY-MM-DD) in Asia/Kolkata timezone. */
export function getTodayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Get the current month string (YYYY-MM) in Asia/Kolkata timezone. */
export function getCurrentMonthIST(now: Date = new Date()): string {
  return getTodayIST(now).slice(0, 7);
}

/** Validate a YYYY-MM string and return a safe fallback if invalid. */
export function normalizeMonth(input?: string | null, now?: Date): string {
  if (input && MONTH_PATTERN.test(input)) return input;
  return getCurrentMonthIST(now);
}

/** Format YYYY-MM as "December 2026" (or short "Dec 2026") using Asia/Kolkata. */
export function formatMonthLabel(
  month: string,
  style: "long" | "short" = "long"
): string {
  if (!MONTH_PATTERN.test(month)) return month;
  const [year, mon] = month.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, mon - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat(APP_LOCALE, {
    timeZone: APP_TIMEZONE,
    month: style,
    year: "numeric",
  }).format(utcDate);
}

/** Format YYYY-MM-DD as "22 Dec 2026" using Asia/Kolkata. */
export function formatDateIST(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateStr;
  }
  const [year, month, day] = parts;
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat(APP_LOCALE, {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(utcDate);
}

/** Return the inclusive first and last date strings (YYYY-MM-DD) for a YYYY-MM month. */
export function getMonthDateRange(month: string): { start: string; end: string } {
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const mm = String(mon).padStart(2, "0");
  const dd = String(daysInMonth).padStart(2, "0");
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${dd}`,
  };
}

/** Return an array of `count` consecutive months ending with `endMonth` (oldest first). */
export function getRecentMonths(endMonth: string, count = 6): string[] {
  const [year, mon] = endMonth.split("-").map(Number);
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(year, mon - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    months.push(`${y}-${m}`);
  }
  return months;
}

/** Calculate total income, total expense, and available balance. */
export function calculateTotals(transactions: TransactionRecord[]): {
  income: number;
  expense: number;
  balance: number;
} {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    const amount = toAmount(tx.amount);
    if (tx.type === "income") {
      income += amount;
    } else if (tx.type === "expense") {
      expense += amount;
    }
  }
  const roundedIncome = roundMoney(income);
  const roundedExpense = roundMoney(expense);
  return {
    income: roundedIncome,
    expense: roundedExpense,
    balance: roundMoney(roundedIncome - roundedExpense),
  };
}

/** Determine budget status from percentage: safe < 80, warning 80–100, exceeded > 100. */
export function getBudgetStatus(
  budget: number,
  percentage: number
): BudgetStatus {
  if (budget <= 0) return "unset";
  if (percentage > 100) return "exceeded";
  if (percentage >= 80) return "warning";
  return "safe";
}

/** Compute budget progress, remaining amount, percentage used, and status label. */
export function calculateBudgetSummary(
  budgetAmount: number | string | null | undefined,
  spentAmount: number | string
): BudgetSummary {
  const budget = budgetAmount == null ? 0 : toAmount(budgetAmount);
  const spent = toAmount(spentAmount);

  if (budget <= 0) {
    return {
      budget: 0,
      spent,
      remaining: 0,
      percentage: 0,
      status: "unset",
    };
  }

  const remaining = roundMoney(budget - spent);
  const percentage = roundMoney((spent / budget) * 100);
  const status = getBudgetStatus(budget, percentage);

  return {
    budget,
    spent,
    remaining,
    percentage,
    status,
  };
}

/** Group expenses by category, sorted highest total first, with share percentages. */
export function calculateCategoryBreakdown(
  transactions: TransactionRecord[],
  type: TransactionType = "expense"
): CategoryBreakdownItem[] {
  const totals = new Map<string, number>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    const amount = toAmount(tx.amount);
    totals.set(tx.category, roundMoney((totals.get(tx.category) ?? 0) + amount));
    grandTotal = roundMoney(grandTotal + amount);
  }

  if (grandTotal <= 0) return [];

  return Array.from(totals.entries())
    .map(([category, total]) => ({
      category,
      total,
      percentage: roundMoney((total / grandTotal) * 100),
    }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));
}

/** Return the single highest spending category, or null if there are no expenses. */
export function getHighestSpendingCategory(
  transactions: TransactionRecord[]
): CategoryBreakdownItem | null {
  const breakdown = calculateCategoryBreakdown(transactions, "expense");
  return breakdown[0] ?? null;
}

/** Build a complete daily expense series for every day in the given YYYY-MM month. */
export function calculateDailySpending(
  transactions: TransactionRecord[],
  month: string
): DailySpendingPoint[] {
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const totalsByDay = new Map<number, number>();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (!tx.date.startsWith(`${month}-`)) continue;
    const day = Number(tx.date.slice(8, 10));
    if (day >= 1 && day <= daysInMonth) {
      totalsByDay.set(
        day,
        roundMoney((totalsByDay.get(day) ?? 0) + toAmount(tx.amount))
      );
    }
  }

  const mm = String(mon).padStart(2, "0");
  const points: DailySpendingPoint[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const label = String(day).padStart(2, "0");
    points.push({
      date: `${year}-${mm}-${label}`,
      day,
      label,
      amount: totalsByDay.get(day) ?? 0,
    });
  }
  return points;
}

/** Aggregate income and expenses for each month in a 6-month (or custom) window. */
export function calculateMonthlySeries(
  transactions: TransactionRecord[],
  endMonth: string,
  count = 6
): MonthlyTotalsPoint[] {
  const months = getRecentMonths(endMonth, count);
  const buckets = new Map<string, { income: number; expense: number }>();

  for (const m of months) {
    buckets.set(m, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const month = tx.date.slice(0, 7);
    const bucket = buckets.get(month);
    if (!bucket) continue;
    const amount = toAmount(tx.amount);
    if (tx.type === "income") {
      bucket.income = roundMoney(bucket.income + amount);
    } else if (tx.type === "expense") {
      bucket.expense = roundMoney(bucket.expense + amount);
    }
  }

  return months.map((month) => {
    const totals = buckets.get(month) ?? { income: 0, expense: 0 };
    return {
      month,
      label: formatMonthLabel(month, "short"),
      income: totals.income,
      expense: totals.expense,
    };
  });
}
