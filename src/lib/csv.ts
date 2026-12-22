import type { TransactionType } from "@/lib/constants";
import { toAmount } from "@/lib/calculations";

export const UTF8_BOM = "\uFEFF";

export interface CsvTransactionRow {
  date: string;
  title: string;
  type: TransactionType;
  category: string;
  amount: number | string;
  description?: string | null;
}

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Neutralise spreadsheet formula injection by prefixing risky leading
 * characters (=, +, -, @, tab, CR) with a single quote.
 */
export function neutralizeCsvCell(value: string): string {
  if (FORMULA_PREFIX_RE.test(value)) {
    return `'${value}`;
  }
  return value;
}

/** Escape a single CSV cell following RFC-4180 quoting and formula safety. */
export function escapeCsvCell(raw: string | number | null | undefined): string {
  const stringValue = raw == null ? "" : String(raw);
  const safeValue = neutralizeCsvCell(stringValue);
  if (/[",\r\n]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

/**
 * Build a UTF-8 BOM CSV string for a list of transactions.
 * Amount is always formatted as a fixed 2-decimal number (no currency symbol)
 * so spreadsheets can sum the column directly.
 */
export function buildTransactionsCsv(rows: CsvTransactionRow[]): string {
  const headers = ["Date", "Title", "Type", "Category", "Amount (INR)", "Description"];
  const lines = [headers.map(escapeCsvCell).join(",")];

  for (const row of rows) {
    const amount = toAmount(row.amount).toFixed(2);
    lines.push(
      [
        row.date,
        row.title,
        row.type,
        row.category,
        amount,
        row.description ?? "",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return `${UTF8_BOM}${lines.join("\r\n")}\r\n`;
}
