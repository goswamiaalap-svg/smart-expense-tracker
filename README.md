# Ledgerly — Smart Expense Tracker

A minimal, high-contrast personal finance web app built with an **editorial Swiss design system** (`#F4F0E6` ivory, `#1C1C1A` charcoal, `#C6F432` acid green, `#1F45C7` cobalt balance panel, `Inter Tight` + `tabular-nums` currency formatting).

- **Live App:** https://smart-expense-tracker-blond-zeta.vercel.app
- **Repository:** https://github.com/goswamiaalap-svg/smart-expense-tracker
- **Currency & Timezone:** `₹` (`en-IN`) · `Asia/Kolkata` (IST)

---

## Features

1. **Authentication & Protected Routes**
   - Register, login, and logout powered by Supabase Auth (`@supabase/ssr`).
   - Next.js 16 `proxy.ts` refreshes session cookies and redirects logged-out visitors away from `/dashboard`, `/transactions`, `/budget`, and `/reports`.
   - Every Server Component and Server Action independently verifies the user via `supabase.auth.getUser()`.
2. **Transactions (Full CRUD)**
   - Add, edit, and delete income and expenses (`title`, `amount`, `category`, `date`, `description`).
   - Live search, filter by type/category/date range, sorting (date/amount), confirmation dialog before delete, and toast notifications.
   - Responsive table on desktop, stacked touch-friendly cards from `360px`.
3. **Dashboard**
   - URL-synced month selector (`?month=YYYY-MM`).
   - Lead **cobalt blue** Available Balance panel, Total Income, Total Expenses, Highest Spending Category, Budget Progress bar, Recharts Daily Spending & Category Breakdown charts, and 5 recent transactions.
4. **Monthly Budget**
   - Set, update, or clear a spending limit per month (`unique (user_id, month)`).
   - Shows spent, remaining/over-budget amount, progress bar, and explicit status badges:
     - **Safe**: below `80%`
     - **Warning**: `80% – 100%`
     - **Exceeded**: above `100%`
5. **Reports & Safe CSV Export**
   - Monthly totals, category breakdown table with percentage bars, and 6-month Income vs. Expense grouped bar chart (Recharts).
   - UTF-8 BOM CSV download with RFC-4180 quoting and spreadsheet formula-injection neutralisation (`=`, `+`, `-`, `@`, `\t`, `\r`).

---

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, `proxy.ts`) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 (`@theme` tokens) + `Inter Tight` / `Inter` |
| Charts | Recharts |
| Icons | `lucide-react` |
| Validation | Zod (shared on client and server) |
| Backend / DB | Supabase (Postgres, Auth, Row Level Security) with `@supabase/ssr` |
| Unit Tests | Vitest |
| Hosting | Vercel |

### How Core Web Fundamentals (HTML / CSS / JS) Are Met

- **HTML → Semantic JSX**: Accessible landmarks (`<header>`, `<nav>`, `<main>`, `<section>`), proper form `<label>`/`aria-invalid`/`aria-describedby` bindings, `<table>` markup for tabular data, and `role="dialog"` / `role="progressbar"` / `role="alert"` attributes.
- **CSS → Tailwind CSS v4**: Editorial Swiss tokens live in `src/app/globals.css` (`@theme inline`) with CSS custom properties, responsive CSS Grid/Flexbox layouts (`360px+`), visible `:focus-visible` rings, `tabular-nums`, and `prefers-reduced-motion` support.
- **JavaScript → TypeScript**: Strict static typing across React Server/Client Components, pure financial calculations (`src/lib/calculations.ts`), safe CSV generation (`src/lib/csv.ts`), Server Actions, and Zod validation schemas.

---

## Database Schema

Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase **SQL Editor**.

```mermaid
erDiagram
    AUTH_USERS ||--o{ TRANSACTIONS : "owns"
    AUTH_USERS ||--o{ BUDGETS : "sets"

    AUTH_USERS {
        uuid id PK
        text email
    }

    TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        text type "income | expense"
        text title "1..120 chars"
        numeric amount "numeric(12,2) > 0"
        text category "1..60 chars"
        date date
        text description "<= 500 chars"
        timestamptz created_at
        timestamptz updated_at
    }

    BUDGETS {
        uuid id PK
        uuid user_id FK
        text month "YYYY-MM (unique per user)"
        numeric amount "numeric(12,2) > 0"
        timestamptz created_at
        timestamptz updated_at
    }
```

### Constraints, Indexes & Security
- **Check constraints**: valid `type`, non-empty `title`/`category`, `amount > 0`, valid `YYYY-MM` month regex, description length cap.
- **Index**: `transactions_user_id_date_idx` on `(user_id, date desc)` for fast monthly and date-range queries.
- **Unique constraint**: `budgets_user_id_month_key` on `(user_id, month)`.
- **Row Level Security (RLS)**: Enabled on both tables with separate `select`, `insert`, `update`, and `delete` policies enforcing `auth.uid() = user_id`.

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project values (**never** commit `.env.local` or expose a `service_role` / secret key):

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase **publishable / anon** key (safe for browser + RLS) |

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

# 3. Run the database schema
# Paste supabase/schema.sql into Supabase Dashboard -> SQL Editor -> Run
# Disable "Confirm email" under Authentication -> Sign In / Providers -> Email

# 4. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Testing & Quality Checks

```bash
npm test          # Vitest unit tests (calculations + CSV safety)
npm run lint      # ESLint checks
npm run build     # TypeScript strict check + Next.js production build
```

---

## Deployment (Vercel)

1. Push the repository to GitHub (`.env.local`, `node_modules`, `.next` are ignored).
2. Import the repo in **Vercel** (`Add New -> Project`).
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in **Settings -> Environment Variables** for Production, Preview, and Development.
4. Click **Deploy**.
5. Optional: under **Settings -> Deployment Protection**, disable **Vercel Authentication** if reviewers need public access without a Vercel account.
