import { redirect } from "next/navigation";
import { AppNav } from "@/components/nav/AppNav";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <AppNav userEmail={user.email ?? "Signed in"} />
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6 md:pb-12 lg:px-8">
        {children}
      </main>
    </div>
  );
}
