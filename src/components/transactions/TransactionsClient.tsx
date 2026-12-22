"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { ALL_CATEGORIES } from "@/lib/constants";
import { calculateTotals, formatDateIST, formatINR } from "@/lib/calculations";
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from "@/lib/actions/transactions";
import type {
  TransactionInput,
  TransactionRow,
} from "@/lib/validation/transaction";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { TransactionFormModal } from "@/components/transactions/TransactionFormModal";

type SortOption = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";

interface TransactionsClientProps {
  initialTransactions: TransactionRow[];
  initialError?: string;
}

export function TransactionsClient({
  initialTransactions,
  initialError,
}: TransactionsClientProps) {
  const { showToast } = useToast();
  const [transactions, setTransactions] =
    useState<TransactionRow[]>(initialTransactions);

  // Filters & sort
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("date_desc");

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRow | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const [formFieldErrors, setFormFieldErrors] = useState<
    Record<string, string> | undefined
  >();

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<TransactionRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const hasActiveFilters =
    search.trim() !== "" ||
    typeFilter !== "all" ||
    categoryFilter !== "all" ||
    fromDate !== "" ||
    toDate !== "";

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "all" && tx.category !== categoryFilter)
        return false;
      if (fromDate && tx.date < fromDate) return false;
      if (toDate && tx.date > toDate) return false;
      if (query) {
        const haystack =
          `${tx.title} ${tx.category} ${tx.description}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "date_asc":
          return (
            a.date.localeCompare(b.date) ||
            a.created_at.localeCompare(b.created_at)
          );
        case "amount_desc":
          return b.amount - a.amount || b.date.localeCompare(a.date);
        case "amount_asc":
          return a.amount - b.amount || b.date.localeCompare(a.date);
        case "date_desc":
        default:
          return (
            b.date.localeCompare(a.date) ||
            b.created_at.localeCompare(a.created_at)
          );
      }
    });
  }, [transactions, search, typeFilter, categoryFilter, fromDate, toDate, sortBy]);

  const filteredTotals = useMemo(
    () => calculateTotals(filteredTransactions),
    [filteredTransactions]
  );

  function resetFilters() {
    setSearch("");
    setTypeFilter("all");
    setCategoryFilter("all");
    setFromDate("");
    setToDate("");
  }

  function openAddModal() {
    setEditingTx(null);
    setFormError(undefined);
    setFormFieldErrors(undefined);
    setIsFormOpen(true);
  }

  function openEditModal(tx: TransactionRow) {
    setEditingTx(tx);
    setFormError(undefined);
    setFormFieldErrors(undefined);
    setIsFormOpen(true);
  }

  async function handleFormSubmit(values: TransactionInput) {
    setIsSubmitting(true);
    setFormError(undefined);
    setFormFieldErrors(undefined);

    const result = editingTx
      ? await updateTransaction(editingTx.id, values)
      : await createTransaction(values);

    setIsSubmitting(false);

    if (!result.success || !result.data) {
      setFormError(result.error ?? "Something went wrong.");
      setFormFieldErrors(result.fieldErrors);
      showToast(result.error ?? "Could not save transaction.", "error");
      return;
    }

    const saved = result.data;
    if (editingTx) {
      setTransactions((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
      showToast("Transaction updated.", "success");
    } else {
      setTransactions((prev) => [saved, ...prev]);
      showToast("Transaction added.", "success");
    }
    setIsFormOpen(false);
    setEditingTx(null);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const result = await deleteTransaction(deleteTarget.id);
    setIsDeleting(false);

    if (!result.success) {
      showToast(result.error ?? "Could not delete transaction.", "error");
      return;
    }

    setTransactions((prev) =>
      prev.filter((item) => item.id !== deleteTarget.id)
    );
    showToast("Transaction deleted.", "success");
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-rule pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Ledger
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Add, edit, search, filter, and sort your income and expenses.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-acid-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add transaction
        </button>
      </div>

      {initialError ? (
        <div
          role="alert"
          className="rounded-[var(--radius-panel)] border border-danger bg-danger-bg px-4 py-3 text-sm text-ink"
        >
          {initialError}
        </div>
      ) : null}

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Showing
          </p>
          <p className="tabular-nums-money mt-1 font-display text-xl font-semibold text-ink">
            {filteredTransactions.length}
          </p>
        </div>
        <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Income
          </p>
          <p className="tabular-nums-money mt-1 font-display text-xl font-semibold text-safe">
            {formatINR(filteredTotals.income, { showDecimals: false })}
          </p>
        </div>
        <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
            Expenses
          </p>
          <p className="tabular-nums-money mt-1 font-display text-xl font-semibold text-danger">
            {formatINR(filteredTotals.expense, { showDecimals: false })}
          </p>
        </div>
        <div className="rounded-[var(--radius-panel)] bg-cobalt p-4 text-white">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/80">
            Net
          </p>
          <p className="tabular-nums-money mt-1 font-display text-xl font-semibold">
            {formatINR(filteredTotals.balance, { showDecimals: false })}
          </p>
        </div>
      </div>

      {/* Filters toolbar */}
      <section
        aria-label="Filter and sort transactions"
        className="space-y-3 rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <label htmlFor="tx-search" className="sr-only">
              Search transactions
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="tx-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, note..."
              className="block min-h-10 w-full rounded-[var(--radius-control)] border border-rule-strong bg-paper py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div>
            <label htmlFor="tx-filter-type" className="sr-only">
              Filter by type
            </label>
            <select
              id="tx-filter-type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | "income" | "expense")
              }
              className="block min-h-10 w-full rounded-[var(--radius-control)] border border-rule-strong bg-paper px-3 py-2 text-sm text-ink"
            >
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>

          <div>
            <label htmlFor="tx-filter-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="tx-filter-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="block min-h-10 w-full rounded-[var(--radius-control)] border border-rule-strong bg-paper px-3 py-2 text-sm text-ink"
            >
              <option value="all">All categories</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tx-sort" className="sr-only">
              Sort transactions
            </label>
            <select
              id="tx-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="block min-h-10 w-full rounded-[var(--radius-control)] border border-rule-strong bg-paper px-3 py-2 text-sm text-ink"
            >
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="amount_desc">Highest amount</option>
              <option value="amount_asc">Lowest amount</option>
            </select>
          </div>

          <div className="flex items-center gap-2 lg:col-span-1">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-rule-strong bg-paper px-3 py-2 text-xs font-semibold text-ink hover:bg-ivory"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            ) : (
              <span className="hidden text-xs text-ink-muted lg:inline">
                Date range below
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-rule pt-3 sm:grid-cols-2 lg:max-w-md">
          <div>
            <label
              htmlFor="tx-from-date"
              className="block text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted"
            >
              From
            </label>
            <input
              id="tx-from-date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-1 block min-h-10 w-full rounded-[var(--radius-control)] border border-rule-strong bg-paper px-3 py-1.5 text-sm text-ink"
            />
          </div>
          <div>
            <label
              htmlFor="tx-to-date"
              className="block text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted"
            >
              To
            </label>
            <input
              id="tx-to-date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1 block min-h-10 w-full rounded-[var(--radius-control)] border border-rule-strong bg-paper px-3 py-1.5 text-sm text-ink"
            />
          </div>
        </div>
      </section>

      {/* Empty state */}
      {filteredTransactions.length === 0 ? (
        <div className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted px-6 py-12 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            {transactions.length === 0
              ? "No transactions yet"
              : "No matching transactions"}
          </p>
          <p className="mt-1.5 text-sm text-ink-muted">
            {transactions.length === 0
              ? "Add your first income or expense to start tracking your balance."
              : "Try clearing or adjusting your search and filters."}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {transactions.length === 0 ? (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-4 py-2 text-sm font-semibold text-ink hover:bg-acid-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add first transaction
              </button>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-10 rounded-[var(--radius-control)] border border-rule-strong bg-paper px-4 py-2 text-sm font-semibold text-ink hover:bg-ivory"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-[var(--radius-panel)] border border-rule md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-rule-strong bg-ivory-muted text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Date</th>
                  <th scope="col" className="px-4 py-3">Title</th>
                  <th scope="col" className="px-4 py-3">Category</th>
                  <th scope="col" className="px-4 py-3">Type</th>
                  <th scope="col" className="px-4 py-3 text-right">Amount</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule bg-ivory">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-ivory-muted/60">
                    <td className="whitespace-nowrap px-4 py-3 text-ink-muted tabular-nums-money">
                      {formatDateIST(tx.date)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{tx.title}</p>
                      {tx.description ? (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-ink-muted">
                          {tx.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">
                      {tx.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-block rounded-[var(--radius-control)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                          tx.type === "income"
                            ? "bg-safe-bg text-safe"
                            : "bg-danger-bg text-danger"
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums-money ${
                        tx.type === "income" ? "text-safe" : "text-danger"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "−"}
                      {formatINR(tx.amount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(tx)}
                          aria-label={`Edit ${tx.title}`}
                          className="rounded-sm p-1.5 text-ink-muted hover:bg-ivory-muted hover:text-ink"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          aria-label={`Delete ${tx.title}`}
                          className="rounded-sm p-1.5 text-ink-muted hover:bg-danger-bg hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked editorial list */}
          <ul className="divide-y divide-rule rounded-[var(--radius-panel)] border border-rule bg-ivory md:hidden">
            {filteredTransactions.map((tx) => (
              <li key={tx.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{tx.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {tx.category} · {formatDateIST(tx.date)}
                    </p>
                  </div>
                  <p
                    className={`shrink-0 text-sm font-semibold tabular-nums-money ${
                      tx.type === "income" ? "text-safe" : "text-danger"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "−"}
                    {formatINR(tx.amount)}
                  </p>
                </div>

                {tx.description ? (
                  <p className="mt-2 text-xs text-ink-muted">{tx.description}</p>
                ) : null}

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={`inline-block rounded-[var(--radius-control)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] ${
                      tx.type === "income"
                        ? "bg-safe-bg text-safe"
                        : "bg-danger-bg text-danger"
                    }`}
                  >
                    {tx.type}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(tx)}
                      className="inline-flex min-h-8 items-center gap-1 rounded-[var(--radius-control)] border border-rule-strong px-2.5 py-1 text-xs font-medium text-ink hover:bg-ivory-muted"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(tx)}
                      className="inline-flex min-h-8 items-center gap-1 rounded-[var(--radius-control)] border border-danger px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger-bg"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {isFormOpen ? (
        <TransactionFormModal
          key={editingTx?.id ?? "new"}
          open={isFormOpen}
          editingTransaction={editingTx}
          isSubmitting={isSubmitting}
          serverError={formError}
          serverFieldErrors={formFieldErrors}
          onClose={() => {
            if (!isSubmitting) {
              setIsFormOpen(false);
              setEditingTx(null);
            }
          }}
          onSubmit={handleFormSubmit}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete transaction?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}" (${formatINR(deleteTarget.amount)})? This action cannot be undone.`
            : ""
        }
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
