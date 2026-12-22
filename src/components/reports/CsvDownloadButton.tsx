"use client";

import { Download } from "lucide-react";
import { buildTransactionsCsv, type CsvTransactionRow } from "@/lib/csv";
import { useToast } from "@/components/ui/ToastProvider";

interface CsvDownloadButtonProps {
  month: string;
  rows: CsvTransactionRow[];
}

export function CsvDownloadButton({ month, rows }: CsvDownloadButtonProps) {
  const { showToast } = useToast();

  function handleDownload() {
    if (rows.length === 0) {
      showToast("No transactions to export for this month.", "info");
      return;
    }

    const csv = buildTransactionsCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `smart-expense-tracker-${month}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    showToast(
      `Exported ${rows.length} rows to smart-expense-tracker-${month}.csv.`,
      "success"
    );
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={rows.length === 0}
      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-acid-hover disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      Download CSV
    </button>
  );
}
