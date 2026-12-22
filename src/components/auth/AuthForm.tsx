"use client";

import { useActionState, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import {
  loginAction,
  registerAction,
  type AuthActionState,
} from "@/lib/actions/auth";
import { loginSchema, registerSchema } from "@/lib/validation/auth";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
}

const initialState: AuthActionState = {};

export function AuthForm({ mode, nextPath }: AuthFormProps) {
  const isRegister = mode === "register";
  const [state, formAction, isPending] = useActionState(
    isRegister ? registerAction : loginAction,
    initialState
  );
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const values = {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    };

    const parsed = isRegister
      ? registerSchema.safeParse(values)
      : loginSchema.safeParse({
          email: values.email,
          password: values.password,
        });

    if (!parsed.success) {
      event.preventDefault();
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = issue.message;
      }
      setClientErrors(errors);
      return;
    }

    setClientErrors({});
  }

  const fieldErrors = { ...state.fieldErrors, ...clientErrors };

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5"
    >
      {!isRegister && nextPath ? (
        <input type="hidden" name="next" value={nextPath} />
      ) : null}

      {state.error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-control)] border border-danger bg-danger-bg px-4 py-3 text-sm text-ink"
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="email"
          className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
          placeholder="you@example.com"
          className="mt-2 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
        />
        {fieldErrors.email ? (
          <p id="email-error" className="mt-1.5 text-xs font-medium text-danger">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          required
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={fieldErrors.password ? "password-error" : undefined}
          placeholder="At least 6 characters"
          className="mt-2 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
        />
        {fieldErrors.password ? (
          <p
            id="password-error"
            className="mt-1.5 text-xs font-medium text-danger"
          >
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      {isRegister ? (
        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink"
          >
            Confirm Password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={
              fieldErrors.confirmPassword ? "confirmPassword-error" : undefined
            }
            placeholder="Re-enter your password"
            className="mt-2 block min-h-11 w-full rounded-[var(--radius-control)] border border-ink bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
          />
          {fieldErrors.confirmPassword ? (
            <p
              id="confirmPassword-error"
              className="mt-1.5 text-xs font-medium text-danger"
            >
              {fieldErrors.confirmPassword}
            </p>
          ) : null}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-ink bg-acid px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-acid-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {isRegister ? "Creating account..." : "Signing in..."}
          </>
        ) : (
          <>
            {isRegister ? "Create account" : "Sign in"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>

      <p className="border-t border-rule pt-4 text-center text-sm text-ink-muted">
        {isRegister ? (
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-ink underline underline-offset-4 hover:opacity-75"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to Smart Expense Tracker?{" "}
            <Link
              href="/register"
              className="font-semibold text-ink underline underline-offset-4 hover:opacity-75"
            >
              Create an account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
