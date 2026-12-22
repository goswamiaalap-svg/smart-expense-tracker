"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatINR,
  type CategoryBreakdownItem,
  type DailySpendingPoint,
} from "@/lib/calculations";

const CATEGORY_COLORS = [
  "#1F45C7",
  "#1C1C1A",
  "#57554E",
  "#3A5DD1",
  "#7D7A70",
  "#9B978C",
];

interface DashboardChartsProps {
  categoryBreakdown: CategoryBreakdownItem[];
  dailySpending: DailySpendingPoint[];
}

export function DashboardCharts({
  categoryBreakdown,
  dailySpending,
}: DashboardChartsProps) {
  const hasDailyExpenses = dailySpending.some((point) => point.amount > 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Daily spending chart */}
      <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5 lg:col-span-7">
        <div className="mb-4 border-b border-rule pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Daily Outflow
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-ink">
            Spending by day
          </h2>
        </div>

        {!hasDailyExpenses ? (
          <div className="flex h-64 items-center justify-center text-center text-sm text-ink-muted">
            No expenses recorded for this month yet.
          </div>
        ) : (
          <div className="h-64 w-full" role="img" aria-label="Bar chart of daily spending for the selected month">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dailySpending}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="2 2"
                  vertical={false}
                  stroke="#D6D0C2"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#57554E", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "#1C1C1A" }}
                  interval={4}
                />
                <YAxis
                  tick={{ fill: "#57554E", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`
                  }
                />
                <Tooltip
                  cursor={{ fill: "#E2DCD0" }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #1C1C1A",
                    borderRadius: "4px",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [
                    formatINR(Number(value ?? 0)),
                    "Spent",
                  ]}
                  labelFormatter={(label) => `Day ${label}`}
                />
                <Bar
                  dataKey="amount"
                  fill="#1F45C7"
                  radius={[2, 2, 0, 0]}
                  maxBarSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Category breakdown chart */}
      <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-5 lg:col-span-5">
        <div className="mb-4 border-b border-rule pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Distribution
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-ink">
            Spending by category
          </h2>
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-center text-sm text-ink-muted">
            Add an expense to see category percentages.
          </div>
        ) : (
          <div className="h-64 w-full" role="img" aria-label="Horizontal bar chart of spending by category">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryBreakdown.slice(0, 6)}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="2 2"
                  horizontal={false}
                  stroke="#D6D0C2"
                />
                <XAxis
                  type="number"
                  tick={{ fill: "#57554E", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "#1C1C1A" }}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`
                  }
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={104}
                  tick={{ fill: "#1C1C1A", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#E2DCD0" }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #1C1C1A",
                    borderRadius: "4px",
                    fontSize: "12px",
                  }}
                  formatter={(value, _name, item) => {
                    const pct = (item?.payload as { percentage?: number })
                      ?.percentage;
                    return [
                      `${formatINR(Number(value ?? 0))}${pct != null ? ` (${pct}%)` : ""}`,
                      "Total",
                    ];
                  }}
                />
                <Bar dataKey="total" radius={[0, 2, 2, 0]} maxBarSize={24}>
                  {categoryBreakdown.slice(0, 6).map((entry, idx) => (
                    <Cell
                      key={entry.category}
                      fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
