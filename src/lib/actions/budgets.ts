"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { toAmount } from "@/lib/calculations";
import { MONTH_PATTERN } from "@/lib/constants";
import { budgetSchema, type BudgetInput } from "@/lib/validation/budget";
import type { ActionResult } from "@/lib/actions/transactions";

function mapZodErrors(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function revalidateBudgetPages() {
  revalidatePath("/budget");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
}

export async function upsertBudget(
  input: BudgetInput
): Promise<ActionResult<{ month: string; amount: number }>> {
  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: mapZodErrors(parsed.error),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be signed in to save a budget." };
  }

  const { data, error } = await supabase
    .from("budgets")
    .upsert(
      {
        user_id: user.id,
        month: parsed.data.month,
        amount: parsed.data.amount,
      },
      { onConflict: "user_id,month" }
    )
    .select("month, amount")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: "Could not save monthly budget. Please try again.",
    };
  }

  revalidateBudgetPages();
  return {
    success: true,
    data: {
      month: data.month,
      amount: toAmount(data.amount),
    },
  };
}

export async function deleteBudget(month: string): Promise<ActionResult> {
  if (!MONTH_PATTERN.test(month)) {
    return { success: false, error: "Invalid month format." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be signed in to remove a budget." };
  }

  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("user_id", user.id)
    .eq("month", month);

  if (error) {
    return {
      success: false,
      error: "Could not remove monthly budget. Please try again.",
    };
  }

  revalidateBudgetPages();
  return { success: true };
}
