"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR, type MonthlyTotalsPoint } from "@/lib/calculations";

interface SixMonthChartProps {
  data: MonthlyTotalsPoint[];
}

export function SixMonthChart({ data }: SixMonthChartProps) {
  const hasAnyData = data.some((point) => point.income > 0 || point.expense > 0);

  if (!hasAnyData) {
    return (
      <div className="flex h-72 items-center justify-center text-center text-sm text-ink-muted">
        No transactions recorded across the last 6 months yet.
      </div>
    );
  }

  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Grouped bar chart comparing monthly income and expenses over six months"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
          barGap={4}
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
          />
          <YAxis
            tick={{ fill: "#57554E", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={58}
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
            formatter={(value, name) => [
              formatINR(Number(value ?? 0)),
              name === "income" ? "Income" : "Expenses",
            ]}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
            formatter={(value) => (value === "income" ? "Income" : "Expenses")}
          />
          <Bar
            dataKey="income"
            fill="#1D6F42"
            radius={[2, 2, 0, 0]}
            maxBarSize={28}
          />
          <Bar
            dataKey="expense"
            fill="#1F45C7"
            radius={[2, 2, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
