"use client";

import type { DashboardKPIs } from "@/lib/types";
import {
  Clock,
  Package,
  TrendUp,
  Truck,
  Warning,
} from "@phosphor-icons/react";

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "teal",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string; weight?: "duotone" | "regular" }>;
  accent?: "teal" | "amber" | "rose" | "slate";
}) {
  const accents = {
    teal: "bg-[var(--accent-dim)] text-[var(--accent)] ring-[var(--accent-glow)]",
    amber: "bg-[var(--warning-dim)] text-[var(--warning)] ring-amber-500/20",
    rose: "bg-[var(--danger-dim)] text-[var(--danger)] ring-rose-500/20",
    slate: "bg-white/5 text-[var(--text-secondary)] ring-white/10",
  };

  return (
    <div className="group surface relative overflow-hidden rounded-2xl p-5 transition-colors duration-300 hover:border-[var(--border-strong)]">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-[var(--accent)] opacity-[0.03] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.06]" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--text-muted)]">
            {label}
          </p>
          <p className="tabular-nums mt-3 font-mono text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            {value}
          </p>
          {hint ? (
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">{hint}</p>
          ) : null}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${accents[accent]}`}
        >
          <Icon className="h-5 w-5" weight="duotone" />
        </div>
      </div>
    </div>
  );
}

export function KpiGrid({ kpis }: { kpis: DashboardKPIs }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <KpiCard
        label="Total orders"
        value={kpis.totalOrders.toLocaleString()}
        icon={Package}
        accent="slate"
      />
      <KpiCard
        label="Delivered"
        value={kpis.deliveredOrders.toLocaleString()}
        icon={Truck}
        accent="teal"
      />
      <KpiCard
        label="Delayed"
        value={kpis.delayedOrders.toLocaleString()}
        icon={Warning}
        accent="amber"
      />
      <KpiCard
        label="On-time rate"
        value={`${kpis.onTimeDeliveryRate.toFixed(1)}%`}
        hint="Delivered ÷ (delivered + delayed)"
        icon={TrendUp}
        accent="teal"
      />
      <KpiCard
        label="Avg delivery"
        value={`${kpis.averageDeliveryTimeDays.toFixed(1)}d`}
        hint="Order to delivery window"
        icon={Clock}
        accent="slate"
      />
    </div>
  );
}
