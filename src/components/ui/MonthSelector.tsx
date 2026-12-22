"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonthLabel } from "@/lib/calculations";

interface MonthSelectorProps {
  month: string; // YYYY-MM
}

function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function MonthSelector({ month }: MonthSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateMonth(nextMonth: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(nextMonth)) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", nextMonth);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => updateMonth(shiftMonth(month, -1))}
        aria-label="Previous month"
        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-rule-strong bg-paper text-ink transition-colors hover:bg-ivory-muted"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="relative">
        <label htmlFor="month-selector" className="sr-only">
          Select month
        </label>
        <input
          id="month-selector"
          type="month"
          value={month}
          onChange={(e) => updateMonth(e.target.value)}
          aria-label={`Selected month: ${formatMonthLabel(month)}`}
          className="min-h-10 rounded-[var(--radius-control)] border border-rule-strong bg-paper px-3 py-1.5 text-sm font-semibold text-ink tabular-nums-money"
        />
      </div>

      <button
        type="button"
        onClick={() => updateMonth(shiftMonth(month, 1))}
        aria-label="Next month"
        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border border-rule-strong bg-paper text-ink transition-colors hover:bg-ivory-muted"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
