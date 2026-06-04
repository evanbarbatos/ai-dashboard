"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { LockKey, Package, SignIn } from "@phosphor-icons/react";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Login failed.");
        return;
      }

      const from = searchParams.get("from") ?? "/";
      router.push(from);
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative z-10 flex min-h-dvh items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-dim)] ring-1 ring-[var(--accent-glow)]">
            <Package className="h-7 w-7 text-[var(--accent)]" weight="duotone" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Sign in to SpaceShip
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Logistics analytics dashboard — credentials verified server-side via SQLite.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="surface-elevated rounded-2xl p-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="username" className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Username
              </label>
              <input
                id="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                required
                className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-glow)]"
              />
            </div>
            <div>
              <label htmlFor="password" className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                className="mt-2 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-glow)]"
              />
            </div>
          </div>

          {error ? (
            <p className="mt-4 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-dim)] px-3 py-2 text-sm text-[var(--danger)]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--bg-base)] transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? (
              "Signing in..."
            ) : (
              <>
                <SignIn className="h-4 w-4" weight="bold" />
                Sign in
              </>
            )}
          </button>
        </form>

        <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <LockKey className="h-4 w-4 text-[var(--accent)]" weight="duotone" />
            <span className="font-medium">Test credentials</span>
          </div>
          <p className="mt-2 font-mono">demo / spaceship2025</p>
          <p className="mt-2 leading-relaxed">
            API clients may also use HTTP Basic Auth with the same credentials.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
