"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Target,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/budget", label: "Budget", icon: Target },
  { href: "/reports", label: "Reports", icon: BarChart3 },
] as const;

interface AppNavProps {
  userEmail: string;
}

export function AppNav({ userEmail }: AppNavProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop minimal Swiss top bar */}
      <header className="sticky top-0 z-30 border-b border-rule bg-ivory/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink"
          >
            <span
              className="inline-block h-3 w-3 rounded-[2px] bg-cobalt"
              aria-hidden="true"
            />
            Smart Expense Tracker
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map(({ href, label }) => {
              const active =
                pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "text-ink"
                      : "text-ink-muted hover:bg-ivory-muted hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {active ? (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-acid ring-1 ring-ink"
                        aria-hidden="true"
                      />
                    ) : null}
                    {label}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <span
              className="hidden max-w-[200px] truncate text-xs text-ink-muted lg:inline"
              title={userEmail}
            >
              {userEmail}
            </span>
            <form action={logoutAction} className="hidden md:block">
              <button
                type="submit"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-rule-strong px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-ivory-muted"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
            </form>
            <span
              className="truncate text-xs text-ink-muted md:hidden max-w-[180px]"
              title={userEmail}
            >
              {userEmail}
            </span>
          </div>
        </div>
      </header>

      {/* Mobile touch-friendly bottom bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-rule-strong bg-ivory pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition-colors ${
                  active ? "bg-ivory-muted text-ink" : "text-ink-muted"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-cobalt" : ""}`}
                  aria-hidden="true"
                />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}

          <form action={logoutAction} className="flex">
            <button
              type="submit"
              className="flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold text-ink-muted transition-colors hover:bg-ivory-muted hover:text-ink"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </form>
        </div>
      </nav>
    </>
  );
}
