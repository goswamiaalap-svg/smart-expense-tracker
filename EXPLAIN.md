# EXPLAIN.md — Architecture & Interview Guide

This guide explains how **Ledgerly (Smart Expense Tracker)** works internally, why each decision was made, and 15 likely interview questions with clear answers.

---

## 1. Request & Data Flow

```mermaid
flowchart LR
    B["Browser (Client Component)"] --> P["src/proxy.ts (Next.js 16)"]
    P -->|"auth.getUser()"| S["Supabase Auth"]
    P -->|"Redirect if logged out"| L["/login"]
    P -->|"Authenticated request"| SC["Server Component / Action"]
    SC -->|"Zod validation + auth.getUser()"| DB["Supabase Postgres (RLS)"]
    DB -->|"Only rows where auth.uid() = user_id"| SC
    SC -->|"Formatted INR props"| B
```

1. **Every request** passes through `src/proxy.ts`, which refreshes `@supabase/ssr` cookies and checks the user session via `supabase.auth.getUser()`.
2. **Reads** happen inside async Server Components (`/dashboard`, `/transactions`, `/budget`, `/reports`), so data arrives pre-rendered and keys never leak.
3. **Writes** go through Server Actions (`src/lib/actions/*.ts`), which validate inputs with Zod, verify `auth.getUser()`, scope queries to `user.id`, and call `revalidatePath()` to refresh affected routes.
4. **Pure calculations** live in `src/lib/calculations.ts` and CSV generation in `src/lib/csv.ts` — both are framework-free and tested directly with Vitest.

---

## 2. Authentication & Route Protection

- **Why `auth.getUser()` instead of `auth.getSession()`?**  
  `getSession()` only reads cookie data locally and can be spoofed or stale. `getUser()` verifies the JWT directly with the Supabase Auth server on every protected request and write.
- **Why `src/proxy.ts`?**  
  Next.js 16 replaced `middleware.ts` with `proxy.ts`. It intercepts routes matching `/dashboard`, `/transactions`, `/budget`, `/reports`, `/login`, and `/register`.
- **Defense in depth**: Even if someone bypassed `proxy.ts`, every Server Component layout/page and every Server Action re-checks `auth.getUser()` — and Postgres RLS blocks unauthorised reads/writes at the database layer.
- **Email confirmation**: Disabled in Supabase Auth settings so evaluators and users can register and immediately land on `/dashboard`.

---

## 3. Row Level Security (RLS)

Both `transactions` and `budgets` enable RLS (`alter table ... enable row level security`). Four policies exist per table:

- `SELECT`: `using (auth.uid() = user_id)` — users only see their own rows.
- `INSERT`: `with check (auth.uid() = user_id)` — users cannot insert rows claiming someone else's `user_id`.
- `UPDATE`: `using (auth.uid() = user_id)` **and** `with check (auth.uid() = user_id)` — users cannot edit another user's rows or reassign ownership.
- `DELETE`: `using (auth.uid() = user_id)` — users can only delete their own rows.

---

## 4. Key Calculations & Formatting

All implemented as pure functions in `src/lib/calculations.ts`:

- **Safe money rounding**: `roundMoney(v) = Math.round((v + Number.EPSILON) * 100) / 100` to avoid JavaScript floating-point drift (e.g., `0.1 + 0.2 = 0.30000000000000004`).
- **Currency**: `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })` produces Indian digit grouping (e.g., `₹1,25,000.00`).
- **Timezone**: `Asia/Kolkata` (`en-CA` formatter) generates `YYYY-MM-DD` and `YYYY-MM` consistently regardless of the server's UTC clock.
- **Available Balance**: `income - expense` for the selected month.
- **Budget Status**:
  - `percentage = (spent / budget) * 100`
  - `< 80%` → **Safe**
  - `80% – 100%` (inclusive) → **Warning**
  - `> 100%` → **Exceeded**
- **Category Breakdown**: sums expenses per category, computes `(categoryTotal / grandTotal) * 100`, sorts descending. The first item is the **Highest Spending Category**.
- **6-Month Series**: builds 6 consecutive `YYYY-MM` buckets (wrapping cleanly across year boundaries) and aggregates income/expense per bucket.

---

## 5. Safe CSV Export (`src/lib/csv.ts`)

1. Prepends a **UTF-8 BOM** (`\uFEFF`) so Microsoft Excel opens the file as UTF-8.
2. Uses **RFC-4180 quoting**: wraps fields containing `,`, `"`, `\n`, or `\r` in double quotes and doubles internal quotes (`""`).
3. **Neutralises formula injection**: prefixes any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) so spreadsheets treat it as plain text instead of executing formulas.
4. Outputs amounts as plain 2-decimal numbers (`25000.00`) so users can run `SUM()` directly on the column.

---

## 6. 15 Interview Q&As

**1. Why did you choose Next.js App Router instead of a separate Express backend?**  
App Router lets me combine React Server Components for fast, secure reads with Server Actions for mutations in one typed repo. It removes boilerplate API routing and deploys cleanly on Vercel.

**2. What is the difference between a Server Component and a Client Component here?**  
Pages like `/dashboard` and `/reports` are Server Components — they verify auth and query Supabase on the server without shipping DB code to the browser. Interactive UI (`AuthForm`, `TransactionsClient`, `BudgetClient`, Recharts charts, `MonthSelector`) uses `"use client"`.

**3. Why do you use `supabase.auth.getUser()` instead of `getSession()`?**  
`getSession()` trusts the local cookie without contacting the Auth server. `getUser()` validates the token server-side every time, preventing forged or revoked sessions from accessing data.

**4. If someone opens DevTools and changes the `user_id` or calls the Supabase API directly, can they read another user's data?**  
No. Postgres Row Level Security enforces `auth.uid() = user_id` on every `select`, `insert`, `update`, and `delete`. Because the anon/publishable key only acts with the caller's verified JWT, Postgres rejects cross-account access.

**5. Why did you never expose `SUPABASE_SERVICE_ROLE_KEY`?**  
The service role key bypasses RLS completely. Exposing it in the browser or committing it to Git would compromise every user's financial records. Our app only uses the publishable/anon key.

**6. How does `src/proxy.ts` work in Next.js 16?**  
Next.js 16 replaced `middleware.ts` with `proxy.ts`. It intercepts page requests, refreshes Supabase auth cookies via `@supabase/ssr`, redirects logged-out users away from protected routes to `/login?next=...`, and redirects already-logged-in users away from `/login` and `/register`.

**7. Why validate with Zod on both client and server?**  
Client-side validation gives instant feedback without a network round trip. Server-side validation is mandatory for security because anyone can bypass browser checks and send malformed payloads directly to a Server Action.

**8. How did you avoid React floating-point bugs with money?**  
Database columns use exact `numeric(12, 2)`. In TypeScript, every arithmetic step passes through `roundMoney()` to round cleanly to 2 decimal places, and Zod rejects amounts with more than 2 decimal places.

**9. How are timezones handled when the server runs in UTC?**  
Helper functions in `src/lib/calculations.ts` explicitly pass `timeZone: "Asia/Kolkata"` to `Intl.DateTimeFormat`. For example, `2026-12-21T20:00:00Z` resolves to `2026-12-22` (IST), matching what Indian users expect.

**10. How did you avoid `useEffect` bugs when editing transactions or switching budget months?**  
Instead of syncing props into state inside `useEffect` (which causes cascading renders), I initialize `useState` from props and pass a React `key` (e.g., `key={editingTx?.id ?? "new"}` or `key={`${month}-${initialBudget ?? "unset"}`}`). React cleanly remounts the form when the target record changes.

**11. Why store the selected month in the URL (`?month=YYYY-MM`)?**  
It keeps Dashboard, Budget, and Reports bookmarkable and refresh-safe, and lets Server Components re-fetch the selected month on the server without extra client-side fetching code.

**12. How does the `budgets` table prevent duplicate budgets for the same month?**  
It defines a composite unique constraint: `constraint budgets_user_id_month_key unique (user_id, month)`. In `budgets.ts`, `upsert(..., { onConflict: "user_id,month" })` updates the existing row or inserts a new one atomically.

**13. What is CSV formula injection and how did you prevent it?**  
If a transaction title starts with `=`, `+`, `-`, or `@`, Excel can interpret it as a formula when opening the exported CSV. `neutralizeCsvCell()` prefixes such values with `'`, and `escapeCsvCell()` follows RFC-4180 quoting rules. All edge cases are tested in `tests/csv.test.ts`.

**14. How is accessibility handled in your design?**  
High-contrast Swiss palette (`#1C1C1A` on `#F4F0E6`, white on `#1F45C7`, acid green buttons always use dark charcoal text), visible `:focus-visible` outlines, `prefers-reduced-motion` support, semantic HTML labels, `aria-invalid`/`aria-describedby` form errors, and `role="dialog"` / `role="progressbar"` / `role="alert"` attributes.

**15. How did you test this project?**  
- **Unit tests (Vitest)**: 20 tests covering INR formatting, IST dates, leap years, totals, budget thresholds (`<80%`, `80–100%`, `>100%`), category breakdown, daily/monthly series, and CSV quoting/security.
- **Static checks**: TypeScript strict mode (`next build`) and ESLint (`npm run lint`).
- **End-to-end checks**: Desktop (`1280×800`) and mobile (`360×740`) verification, register/login/logout/protected-route testing, live Vercel smoke test, and two-account RLS isolation check.
