"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Trash2 } from "lucide-react";
import {
  calculateBudgetSummary,
  formatINR,
  formatMonthLabel,
} from "@/lib/calculations";
import { budgetSchema } from "@/lib/validation/budget";
import { deleteBudget, upsertBudget } from "@/lib/actions/budgets";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface BudgetClientProps {
  month: string;
  initialBudget: number | null;
  spent: number;
  loadError?: string;
}

const STATUS_META = {
  safe: {
    label: "Safe",
    rule: "Under 80% of budget used",
    badgeClass: "bg-safe-bg text-safe border-safe",
    barClass: "bg-safe",
    panelClass: "border-safe/40 bg-safe-bg/50",
  },
  warning: {
    label: "Warning",
    rule: "Between 80% and 100% of budget used",
    badgeClass: "bg-warn-bg text-warn border-warn",
    barClass: "bg-warn",
    panelClass: "border-warn/40 bg-warn-bg/50",
  },
  exceeded: {
    label: "Exceeded",
    rule: "Above 100% of budget used",
    badgeClass: "bg-danger-bg text-danger border-danger",
    barClass: "bg-danger",
    panelClass: "border-danger/40 bg-danger-bg/50",
  },
  unset: {
    label: "Not set",
    rule: "No monthly target configured yet",
    badgeClass: "bg-ivory text-ink-muted border-rule-strong",
    barClass: "bg-ink-muted",
    panelClass: "border-rule bg-ivory-muted",
  },
} as const;

export function BudgetClient({
  month,
  initialBudget,
  spent,
  loadError,
}: BudgetClientProps) {
  const { showToast } = useToast();
  const [savedBudget, setSavedBudget] = useState<number | null>(initialBudget);
  const [amountInput, setAmountInput] = useState(
    initialBudget != null ? String(initialBudget) : ""
  );
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const summary = calculateBudgetSummary(savedBudget, spent);
  const statusInfo = STATUS_META[summary.status];
  const progressWidth = Math.min(Math.max(summary.percentage, 0), 100);
  const monthLabel = formatMonthLabel(month);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = budgetSchema.safeParse({
      month,
      amount: amountInput,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid budget.");
      return;
    }

    setError(undefined);
    setIsSaving(true);
    const result = await upsertBudget(parsed.data);
    setIsSaving(false);

    if (!result.success || !result.data) {
      const msg = result.error ?? "Could not save budget.";
      setError(result.fieldErrors?.amount ?? msg);
      showToast(msg, "error");
      return;
    }

    setSavedBudget(result.data.amount);
    setAmountInput(String(result.data.amount));
    showToast(`Budget saved for ${monthLabel}.`, "success");
  }

  async function handleConfirmDelete() {
    setIsDeleting(true);
    const result = await deleteBudget(month);
    setIsDeleting(false);

    if (!result.success) {
      showToast(result.error ?? "Could not remove budget.", "error");
      return;
    }

    setSavedBudget(null);
    setAmountInput("");
    setShowDeleteDialog(false);
    showToast(`Budget cleared for ${monthLabel}.`, "success");
  }

  return (
    <div className="space-y-8">
      {loadError ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-danger bg-danger-bg px-4 py-3 text-sm text-ink"
        >
          {loadError}
        </div>
      ) : null}

      {/* Asymmetric lead grid: Status overview + Set/Update form */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Progress & Metrics panel */}
        <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                {monthLabel} Status
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                {summary.status === "unset"
                  ? "Set a spending limit"
                  : `${summary.percentage}% of budget used`}
              </h2>
              <p className="mt-1 text-xs text-ink-muted">{statusInfo.rule}</p>
            </div>

            <span
              className={`rounded-[var(--radius-control)] border px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] ${statusInfo.badgeClass}`}
            >
              {statusInfo.label}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                Budget
              </p>
              <p className="tabular-nums-money mt-1.5 font-display text-xl font-bold text-ink">
                {summary.status === "unset"
                  ? "—"
                  : formatINR(summary.budget)}
              </p>
            </div>

            <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                Spent
              </p>
              <p className="tabular-nums-money mt-1.5 font-display text-xl font-bold text-danger">
                {formatINR(summary.spent)}
              </p>
            </div>

            <div
              className={`rounded-[var(--radius-panel)] p-4 ${
                summary.status === "exceeded"
                  ? "border border-danger bg-danger-bg text-ink"
                  : "bg-cobalt text-white"
              }`}
            >
              <p
                className={`text-[11px] font-medium uppercase tracking-[0.12em] ${
                  summary.status === "exceeded"
                    ? "text-danger"
                    : "text-white/80"
                }`}
              >
                {summary.remaining < 0 ? "Over Budget" : "Remaining"}
              </p>
              <p className="tabular-nums-money mt-1.5 font-display text-xl font-bold">
                {summary.status === "unset"
                  ? "—"
                  : formatINR(Math.abs(summary.remaining))}
              </p>
            </div>
          </div>

          {/* Visual progress bar */}
          {summary.status !== "unset" ? (
            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Progress</span>
                <span className="tabular-nums-money font-semibold text-ink">
                  {summary.percentage}%
                </span>
              </div>
              <div
                className="h-4 w-full overflow-hidden rounded-[var(--radius-control)] border border-rule bg-ivory"
                role="progressbar"
                aria-valuenow={Math.round(summary.percentage)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Monthly budget progress"
              >
                <div
                  className={`h-full transition-all duration-300 ${statusInfo.barClass}`}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-medium uppercase tracking-[0.08em] text-ink-muted tabular-nums-money">
                <span>0%</span>
                <span>80% warning</span>
                <span>100% limit</span>
              </div>
            </div>
          ) : null}

          <div className="mt-6 border-t border-rule pt-4">
            <Link
              href={`/dashboard?month=${month}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline underline-offset-4 hover:opacity-75"
            >
              View {monthLabel} on Dashboard
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Form panel */}
        <section className="rounded-[var(--radius-panel)] border border-rule-strong bg-ivory p-6 lg:col-span-5">
          <div className="border-b border-rule pb-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Configure Target
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-ink">
              {savedBudget != null
                ? "Update monthly budget"
                : "Set monthly budget"}
            </h2>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="budget-amount"
                className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
              >
                Amount for {monthLabel} (₹)
              </label>
              <input
                id="budget-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (error) setError(undefined);
                }}
                placeholder="e.g. 20000"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "budget-amount-error" : undefined}
                className="tabular-nums-money mt-2 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70"
              />
              {error ? (
                <p
                  id="budget-amount-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-danger"
                >
                  {error}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-acid-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : savedBudget != null ? (
                "Update budget"
              ) : (
                "Save budget"
              )}
            </button>

            {savedBudget != null ? (
              <button
                type="button"
                onClick={() => setShowDeleteDialog(true)}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-danger px-4 py-2 text-xs font-semibold text-danger transition-colors hover:bg-danger-bg"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear budget for {monthLabel}
              </button>
            ) : null}
          </form>

          {/* Threshold legend */}
          <dl className="mt-6 space-y-2 border-t border-rule pt-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-ink">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-safe" aria-hidden="true" />
                Safe
              </dt>
              <dd className="tabular-nums-money text-ink-muted">Below 80%</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-ink">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-warn" aria-hidden="true" />
                Warning
              </dt>
              <dd className="tabular-nums-money text-ink-muted">80% – 100%</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-ink">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-danger" aria-hidden="true" />
                Exceeded
              </dt>
              <dd className="tabular-nums-money text-ink-muted">Above 100%</dd>
            </div>
          </dl>
        </section>
      </div>

      <ConfirmDialog
        open={showDeleteDialog}
        title="Clear monthly budget?"
        description={`Remove the spending target of ${formatINR(savedBudget ?? 0)} for ${monthLabel}? Your transactions will not be affected.`}
        confirmLabel="Clear budget"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setShowDeleteDialog(false);
        }}
      />
    </div>
  );
}
