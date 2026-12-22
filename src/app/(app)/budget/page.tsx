import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function BudgetPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-rule pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
          Planning
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Budget
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Route protected for{" "}
          <span className="font-medium text-ink">{user.email}</span>. Monthly
          budget targets and safe/warning/exceeded tracking arrive in Phase 5.
        </p>
      </div>
    </div>
  );
}
