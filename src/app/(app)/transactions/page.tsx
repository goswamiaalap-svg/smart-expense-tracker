import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { listTransactions } from "@/lib/actions/transactions";
import { TransactionsClient } from "@/components/transactions/TransactionsClient";

export default async function TransactionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const result = await listTransactions();

  return (
    <TransactionsClient
      initialTransactions={result.data ?? []}
      initialError={result.success ? undefined : result.error}
    />
  );
}
