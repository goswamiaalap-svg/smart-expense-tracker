import { describe, expect, it } from "vitest";
import {
  calculateBudgetSummary,
  calculateCategoryBreakdown,
  calculateDailySpending,
  calculateMonthlySeries,
  calculateTotals,
  formatINR,
  getBudgetStatus,
  getHighestSpendingCategory,
  getMonthDateRange,
  getRecentMonths,
  getTodayIST,
  normalizeMonth,
  type TransactionRecord,
} from "@/lib/calculations";

const sampleTransactions: TransactionRecord[] = [
  {
    id: "1",
    type: "income",
    title: "Monthly Stipend",
    amount: 25000,
    category: "Salary",
    date: "2026-12-01",
  },
  {
    id: "2",
    type: "income",
    title: "Freelance Landing Page",
    amount: "8500.50",
    category: "Freelance",
    date: "2026-12-10",
  },
  {
    id: "3",
    type: "expense",
    title: "Hostel Rent",
    amount: 9500,
    category: "Rent & Housing",
    date: "2026-12-02",
  },
  {
    id: "4",
    type: "expense",
    title: "Groceries",
    amount: 2400.25,
    category: "Food & Dining",
    date: "2026-12-05",
  },
  {
    id: "5",
    type: "expense",
    title: "Dinner",
    amount: 600,
    category: "Food & Dining",
    date: "2026-12-05",
  },
];

describe("formatINR", () => {
  it("formats currency with Indian grouping and rupee symbol", () => {
    expect(formatINR(125000)).toBe("₹1,25,000.00");
    expect(formatINR(125000, { showDecimals: false })).toBe("₹1,25,000");
    expect(formatINR("8500.5")).toBe("₹8,500.50");
  });
});

describe("date helpers (Asia/Kolkata)", () => {
  it("shifts UTC late-night time into the next calendar day in IST", () => {
    // 2026-12-21T20:00:00Z is 2026-12-22 01:30 IST
    const date = new Date("2026-12-21T20:00:00.000Z");
    expect(getTodayIST(date)).toBe("2026-12-22");
  });

  it("normalizes invalid month strings to the current IST month", () => {
    const fixed = new Date("2026-12-22T10:00:00.000Z");
    expect(normalizeMonth("2026-08", fixed)).toBe("2026-08");
    expect(normalizeMonth("2026-13", fixed)).toBe("2026-12");
    expect(normalizeMonth("invalid", fixed)).toBe("2026-12");
    expect(normalizeMonth(null, fixed)).toBe("2026-12");
  });

  it("returns exact first and last day including leap-year February", () => {
    expect(getMonthDateRange("2026-12")).toEqual({
      start: "2026-12-01",
      end: "2026-12-31",
    });
    expect(getMonthDateRange("2024-02")).toEqual({
      start: "2024-02-01",
      end: "2024-02-29",
    });
  });

  it("builds consecutive recent months wrapping across years", () => {
    expect(getRecentMonths("2026-02", 6)).toEqual([
      "2025-09",
      "2025-10",
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
  });
});

describe("calculateTotals", () => {
  it("computes income, expense, and available balance accurately", () => {
    const totals = calculateTotals(sampleTransactions);
    expect(totals).toEqual({
      income: 33500.5,
      expense: 12500.25,
      balance: 21000.25,
    });
  });

  it("returns zeros for an empty list", () => {
    expect(calculateTotals([])).toEqual({ income: 0, expense: 0, balance: 0 });
  });
});

describe("budget status and summary", () => {
  it("follows safe (<80%), warning (80-100%), and exceeded (>100%) rules", () => {
    expect(getBudgetStatus(10000, 79.99)).toBe("safe");
    expect(getBudgetStatus(10000, 80)).toBe("warning");
    expect(getBudgetStatus(10000, 100)).toBe("warning");
    expect(getBudgetStatus(10000, 100.01)).toBe("exceeded");
    expect(getBudgetStatus(0, 0)).toBe("unset");
  });

  it("calculates remaining amount and percentage", () => {
    expect(calculateBudgetSummary(15000, 12000)).toEqual({
      budget: 15000,
      spent: 12000,
      remaining: 3000,
      percentage: 80,
      status: "warning",
    });

    expect(calculateBudgetSummary(10000, 12500)).toEqual({
      budget: 10000,
      spent: 12500,
      remaining: -2500,
      percentage: 125,
      status: "exceeded",
    });

    expect(calculateBudgetSummary(null, 500)).toEqual({
      budget: 0,
      spent: 500,
      remaining: 0,
      percentage: 0,
      status: "unset",
    });
  });
});

describe("category breakdown and highest spending category", () => {
  it("groups expenses descending with percentages", () => {
    const breakdown = calculateCategoryBreakdown(sampleTransactions, "expense");
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0].category).toBe("Rent & Housing");
    expect(breakdown[0].total).toBe(9500);
    expect(breakdown[0].percentage).toBeCloseTo(76, 1);
    expect(breakdown[1].category).toBe("Food & Dining");
    expect(breakdown[1].total).toBe(3000.25);
    expect(breakdown[1].percentage).toBeCloseTo(24, 1);
  });

  it("returns the top spending category or null when none exist", () => {
    expect(getHighestSpendingCategory(sampleTransactions)?.category).toBe(
      "Rent & Housing"
    );
    expect(getHighestSpendingCategory([])).toBeNull();
  });
});

describe("calculateDailySpending", () => {
  it("fills every day of the month and sums same-day expenses", () => {
    const series = calculateDailySpending(sampleTransactions, "2026-12");
    expect(series).toHaveLength(31);
    expect(series.find((p) => p.day === 2)?.amount).toBe(9500);
    expect(series.find((p) => p.day === 5)?.amount).toBe(3000.25);
    expect(series.find((p) => p.day === 1)?.amount).toBe(0);
  });
});

describe("calculateMonthlySeries", () => {
  it("aggregates income and expense across a 6-month window", () => {
    const series = calculateMonthlySeries(
      [
        ...sampleTransactions,
        {
          id: "6",
          type: "expense",
          title: "Previous Month Books",
          amount: 1200,
          category: "Education",
          date: "2026-10-14",
        },
      ],
      "2026-12",
      6
    );
    expect(series).toHaveLength(6);
    expect(series[0].month).toBe("2026-07");
    expect(series[3]).toMatchObject({
      month: "2026-10",
      income: 0,
      expense: 1200,
    });
    expect(series[5]).toMatchObject({
      month: "2026-12",
      income: 33500.5,
      expense: 12500.25,
    });
  });
});
