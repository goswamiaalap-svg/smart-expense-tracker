import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SamplePreview } from "@/components/landing/SamplePreview";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-ivory text-ink">
      {/* Minimal Swiss top header */}
      <header className="border-b border-rule">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink"
          >
            <span
              className="inline-block h-3 w-3 rounded-[2px] bg-cobalt"
              aria-hidden="true"
            />
            Smart Expense Tracker
          </Link>

          <nav aria-label="Account navigation" className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-ivory-muted"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-[var(--radius-control)] border border-ink bg-acid px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-acid-hover"
            >
              Register
            </Link>
          </nav>
        </div>
      </header>

      {/* Main asymmetric editorial hero */}
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Oversized typography + CTAs */}
          <div className="lg:col-span-6 lg:pt-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
              <span
                className="h-2 w-2 rounded-full bg-acid ring-1 ring-ink"
                aria-hidden="true"
              />
              Smart Expense Tracker · INR
            </p>

            <h1 className="mt-5 font-display text-5xl font-bold leading-[0.95] tracking-[-0.04em] text-ink sm:text-6xl lg:text-7xl">
              Know where it goes.
            </h1>

            <p className="mt-6 max-w-md text-base leading-relaxed text-ink-muted sm:text-lg">
              A quiet, high-contrast personal ledger for tracking income, daily
              expenses, monthly budgets, and clean CSV reports.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-acid-hover"
              >
                Create account
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-[var(--radius-control)] border border-ink px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-ivory-muted"
              >
                Sign in
              </Link>
            </div>

            {/* Thin editorial index strip */}
            <dl className="mt-12 grid grid-cols-3 gap-4 border-t border-rule pt-6">
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                  Currency
                </dt>
                <dd className="tabular-nums-money mt-1 font-display text-lg font-semibold text-ink">
                  ₹ INR
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                  Timezone
                </dt>
                <dd className="mt-1 font-display text-lg font-semibold text-ink">
                  IST
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                  Security
                </dt>
                <dd className="mt-1 font-display text-lg font-semibold text-ink">
                  RLS
                </dd>
              </div>
            </dl>
          </div>

          {/* Right column: Asymmetric sample preview */}
          <div className="lg:col-span-6">
            <SamplePreview />
          </div>
        </div>
      </main>
    </div>
  );
}
