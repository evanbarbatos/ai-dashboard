"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ChartLineUp,
  ChatCircleDots,
  Package,
  SignOut,
  Sparkle,
} from "@phosphor-icons/react";
import { ChatInterface } from "@/components/ChatInterface";
import { DynamicChart } from "@/components/DynamicChart";
import { KpiGrid } from "@/components/KpiGrid";
import { DashboardSkeleton } from "@/components/Skeleton";
import type { ChartPoint, DashboardKPIs } from "@/lib/types";

interface DashboardData {
  kpis: DashboardKPIs;
  charts: {
    orderVolume: ChartPoint[];
    deliveryPerformance: ChartPoint[];
    carrierBreakdown: ChartPoint[];
  };
}

const tabs = [
  { id: "dashboard" as const, label: "Overview", icon: ChartLineUp },
  { id: "ask" as const, label: "Ask AI", icon: ChatCircleDots },
];

export function AppShell() {
  const [tab, setTab] = useState<"dashboard" | "ask">("dashboard");
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => setUsername(payload?.username ?? null))
      .catch(() => setUsername(null));
  }, []);

  useEffect(() => {
    fetch("/api/dashboard", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Unauthorized");
        return res.json();
      })
      .then(setData)
      .catch(() => setError("Could not load dashboard data. Refresh to try again."));
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    window.location.href = "/login";
  }

  return (
    <div className="relative z-10 min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-6 py-4 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-dim)] ring-1 ring-[var(--accent-glow)]">
              <Package className="h-5 w-5 text-[var(--accent)]" weight="duotone" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
                SpaceShip Logistics
              </p>
              <h1 className="text-balance text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Operations intelligence
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <nav className="flex items-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              {tabs.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      active
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="tab-pill"
                        className="absolute inset-0 rounded-xl bg-[var(--bg-elevated)] ring-1 ring-[var(--border-strong)]"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    ) : null}
                    <Icon className="relative h-4 w-4" weight={active ? "duotone" : "regular"} />
                    <span className="relative">{label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="hidden items-center gap-2 sm:flex">
              {username ? (
                <span className="text-xs text-[var(--text-muted)]">
                  {username}
                </span>
              ) : null}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <SignOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-8 lg:px-8 lg:py-10">
        <AnimatePresence mode="wait">
          {tab === "dashboard" ? (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              <section className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                    Fleet performance
                  </h2>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--text-muted)]">
                    400 orders across US, UK, and EU lanes — refreshed from live operational data.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                  <Sparkle className="h-3.5 w-3.5 text-[var(--accent)]" weight="duotone" />
                  Jan – Dec 2025
                </div>
              </section>

              {error ? (
                <div className="rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-dim)] px-5 py-4 text-sm text-[var(--danger)]">
                  {error}
                </div>
              ) : null}

              {!data && !error ? <DashboardSkeleton /> : null}

              {data ? (
                <>
                  <KpiGrid kpis={data.kpis} />
                  <div className="grid gap-6 xl:grid-cols-5">
                    <div className="xl:col-span-3">
                      <DynamicChart
                        type="line"
                        title="Order volume"
                        subtitle="Monthly shipment count across all regions"
                        data={data.charts.orderVolume}
                      />
                    </div>
                    <div className="xl:col-span-2">
                      <DynamicChart
                        type="bar"
                        title="Carrier mix"
                        subtitle="Distribution by fulfillment partner"
                        data={data.charts.carrierBreakdown}
                      />
                    </div>
                  </div>
                  <DynamicChart
                    type="bar"
                    title="Delivery performance"
                    subtitle="On-time deliveries vs delayed shipments by month"
                    data={data.charts.deliveryPerformance}
                    series={[
                      { key: "value", label: "On-time" },
                      { key: "value2", label: "Delayed" },
                    ]}
                  />
                </>
              ) : null}
            </motion.div>
          ) : (
            <motion.div
              key="ask"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
            >
              <section className="mb-8">
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Natural language analytics
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
                  Ask operational questions in plain English. Every answer is computed from data —
                  never guessed — with full explainability.
                </p>
              </section>
              <ChatInterface />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
