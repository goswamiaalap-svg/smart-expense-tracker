"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type TransactionType,
} from "@/lib/constants";
import { getTodayIST } from "@/lib/calculations";
import {
  transactionSchema,
  type TransactionInput,
  type TransactionRow,
} from "@/lib/validation/transaction";

interface TransactionFormModalProps {
  open: boolean;
  editingTransaction: TransactionRow | null;
  isSubmitting: boolean;
  serverError?: string;
  serverFieldErrors?: Record<string, string>;
  onClose: () => void;
  onSubmit: (values: TransactionInput) => Promise<void>;
}

export function TransactionFormModal({
  open,
  editingTransaction,
  isSubmitting,
  serverError,
  serverFieldErrors,
  onClose,
  onSubmit,
}: TransactionFormModalProps) {
  const [type, setType] = useState<TransactionType>(
    editingTransaction?.type ?? "expense"
  );
  const [title, setTitle] = useState(editingTransaction?.title ?? "");
  const [amount, setAmount] = useState(
    editingTransaction ? String(editingTransaction.amount) : ""
  );
  const [category, setCategory] = useState<string>(
    editingTransaction?.category ?? EXPENSE_CATEGORIES[0]
  );
  const [date, setDate] = useState(editingTransaction?.date ?? getTodayIST());
  const [description, setDescription] = useState(
    editingTransaction?.description ?? ""
  );
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const categories =
    type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const fieldErrors = { ...serverFieldErrors, ...clientErrors };

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    const nextList =
      nextType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!(nextList as readonly string[]).includes(category)) {
      setCategory(nextList[0]);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = transactionSchema.safeParse({
      type,
      title,
      amount,
      category,
      date,
      description,
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = issue.message;
      }
      setClientErrors(errors);
      return;
    }

    setClientErrors({});
    await onSubmit(parsed.data);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-[var(--radius-panel)] border border-rule-strong bg-ivory p-5 sm:max-w-lg sm:rounded-[var(--radius-panel)] sm:p-6">
        <div className="flex items-center justify-between gap-4 border-b border-rule pb-3">
          <h2
            id="tx-modal-title"
            className="font-display text-xl font-bold text-ink"
          >
            {editingTransaction ? "Edit transaction" : "Add transaction"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close form"
            className="rounded-sm p-1 text-ink-muted hover:bg-ivory-muted hover:text-ink disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {serverError ? (
            <div
              role="alert"
              className="rounded-[var(--radius-control)] border border-danger bg-danger-bg px-3.5 py-2.5 text-sm text-ink"
            >
              {serverError}
            </div>
          ) : null}

          {/* Type toggle */}
          <fieldset>
            <legend className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
              Type
            </legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange("expense")}
                aria-pressed={type === "expense"}
                className={`min-h-10 rounded-[var(--radius-control)] border px-3 py-2 text-sm font-semibold transition-colors ${
                  type === "expense"
                    ? "border-ink bg-ink text-ivory"
                    : "border-rule-strong bg-paper text-ink hover:bg-ivory-muted"
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange("income")}
                aria-pressed={type === "income"}
                className={`min-h-10 rounded-[var(--radius-control)] border px-3 py-2 text-sm font-semibold transition-colors ${
                  type === "income"
                    ? "border-ink bg-acid text-ink"
                    : "border-rule-strong bg-paper text-ink hover:bg-ivory-muted"
                }`}
              >
                Income
              </button>
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="tx-title"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
            >
              Title
            </label>
            <input
              id="tx-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === "income" ? "e.g. Monthly Stipend" : "e.g. Groceries"}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? "tx-title-error" : undefined}
              className="mt-1.5 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
            />
            {fieldErrors.title ? (
              <p id="tx-title-error" className="mt-1 text-xs font-medium text-danger">
                {fieldErrors.title}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
              >
                Amount (₹)
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                aria-invalid={Boolean(fieldErrors.amount)}
                aria-describedby={fieldErrors.amount ? "tx-amount-error" : undefined}
                className="tabular-nums-money mt-1.5 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
              {fieldErrors.amount ? (
                <p id="tx-amount-error" className="mt-1 text-xs font-medium text-danger">
                  {fieldErrors.amount}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
              >
                Date (IST)
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-invalid={Boolean(fieldErrors.date)}
                aria-describedby={fieldErrors.date ? "tx-date-error" : undefined}
                className="mt-1.5 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2 text-sm text-ink"
              />
              {fieldErrors.date ? (
                <p id="tx-date-error" className="mt-1 text-xs font-medium text-danger">
                  {fieldErrors.date}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-category"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
            >
              Category
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-invalid={Boolean(fieldErrors.category)}
              aria-describedby={
                fieldErrors.category ? "tx-category-error" : undefined
              }
              className="mt-1.5 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2 text-sm text-ink"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category ? (
              <p
                id="tx-category-error"
                className="mt-1 text-xs font-medium text-danger"
              >
                {fieldErrors.category}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="tx-description"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
            >
              Description <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <textarea
              id="tx-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note..."
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description ? "tx-description-error" : undefined
              }
              className="mt-1.5 block w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
            />
            {fieldErrors.description ? (
              <p
                id="tx-description-error"
                className="mt-1 text-xs font-medium text-danger"
              >
                {fieldErrors.description}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-rule pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-10 rounded-[var(--radius-control)] border border-rule-strong px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-ivory-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-acid-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : editingTransaction ? (
                "Save changes"
              ) : (
                "Add transaction"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
