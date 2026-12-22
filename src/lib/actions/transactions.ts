"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { toAmount } from "@/lib/calculations";
import {
  transactionIdSchema,
  transactionSchema,
  type TransactionInput,
  type TransactionRow,
} from "@/lib/validation/transaction";

export interface ActionResult<T = undefined> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

function mapZodErrors(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function revalidateAppPages() {
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/budget");
  revalidatePath("/reports");
}

function normalizeRow(row: {
  id: string;
  user_id: string;
  type: "income" | "expense";
  title: string;
  amount: number | string;
  category: string;
  date: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}): TransactionRow {
  return {
    ...row,
    amount: toAmount(row.amount),
    description: row.description ?? "",
  };
}

export async function listTransactions(): Promise<ActionResult<TransactionRow[]>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be signed in to view transactions." };
  }

  const { data, error } = await supabase
    .from("transactions")
    .select(
      "id, user_id, type, title, amount, category, date, description, created_at, updated_at"
    )
    .eq("user_id", user.id)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return { success: false, error: "Could not load transactions. Please try again." };
  }

  return {
    success: true,
    data: (data ?? []).map(normalizeRow),
  };
}

export async function createTransaction(
  input: TransactionInput
): Promise<ActionResult<TransactionRow>> {
  const parsed = transactionSchema.safeParse(input);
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
    return { success: false, error: "You must be signed in to add a transaction." };
  }

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      type: parsed.data.type,
      title: parsed.data.title,
      amount: parsed.data.amount,
      category: parsed.data.category,
      date: parsed.data.date,
      description: parsed.data.description,
    })
    .select(
      "id, user_id, type, title, amount, category, date, description, created_at, updated_at"
    )
    .single();

  if (error || !data) {
    return { success: false, error: "Could not save transaction. Please try again." };
  }

  revalidateAppPages();
  return { success: true, data: normalizeRow(data) };
}

export async function updateTransaction(
  id: string,
  input: TransactionInput
): Promise<ActionResult<TransactionRow>> {
  const idCheck = transactionIdSchema.safeParse(id);
  if (!idCheck.success) {
    return { success: false, error: "Invalid transaction ID." };
  }

  const parsed = transactionSchema.safeParse(input);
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
    return { success: false, error: "You must be signed in to edit a transaction." };
  }

  const { data, error } = await supabase
    .from("transactions")
    .update({
      type: parsed.data.type,
      title: parsed.data.title,
      amount: parsed.data.amount,
      category: parsed.data.category,
      date: parsed.data.date,
      description: parsed.data.description,
    })
    .eq("id", idCheck.data)
    .eq("user_id", user.id)
    .select(
      "id, user_id, type, title, amount, category, date, description, created_at, updated_at"
    )
    .single();

  if (error || !data) {
    return { success: false, error: "Could not update transaction. Please try again." };
  }

  revalidateAppPages();
  return { success: true, data: normalizeRow(data) };
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const idCheck = transactionIdSchema.safeParse(id);
  if (!idCheck.success) {
    return { success: false, error: "Invalid transaction ID." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be signed in to delete a transaction." };
  }

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", idCheck.data)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: "Could not delete transaction. Please try again." };
  }

  revalidateAppPages();
  return { success: true };
}
