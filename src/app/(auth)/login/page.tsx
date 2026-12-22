import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;

  return (
    <div className="min-h-screen bg-ivory text-ink">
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
          <Link
            href="/"
            className="text-sm font-medium text-ink-muted transition-colors hover:text-ink"
          >
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-12 lg:px-8 lg:py-20">
        <div className="lg:col-span-6 lg:pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            Welcome Back
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-[0.98] tracking-[-0.04em] sm:text-5xl">
            Sign in to your ledger.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
            Your transactions, monthly budgets, and reports are isolated per
            account using Supabase Row Level Security.
          </p>
        </div>

        <div className="rounded-[var(--radius-panel)] border border-rule-strong bg-ivory-muted p-6 sm:p-8 lg:col-span-5 lg:col-start-8">
          <AuthForm mode="login" nextPath={next} />
        </div>
      </main>
    </div>
  );
}
