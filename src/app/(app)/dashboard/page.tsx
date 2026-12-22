import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-rule pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
          Overview
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Signed in as <span className="font-medium text-ink">{user.email}</span>.
          Authentication and route protection are active.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <section className="rounded-[var(--radius-panel)] bg-cobalt p-6 text-white md:col-span-7">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-white/80">
            Session Verified
          </p>
          <p className="mt-2 font-display text-2xl font-semibold">
            Ready for live data
          </p>
          <p className="mt-3 text-sm text-white/85">
            Balance, income, expenses, charts, and recent transactions connect
            to your Supabase rows in Phases 3 and 4.
          </p>
        </section>

        <section className="rounded-[var(--radius-panel)] border border-rule bg-ivory-muted p-6 md:col-span-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
            Next Steps
          </p>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            <li>Phase 3 — Transactions CRUD & filters</li>
            <li>Phase 4 — Dashboard charts & month selector</li>
            <li>Phase 5 — Monthly budgets</li>
            <li>Phase 6 — Reports & safe CSV export</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
