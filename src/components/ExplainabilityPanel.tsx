"use client";

import type { Explainability } from "@/lib/types";
import { MagnifyingGlass, SlidersHorizontal } from "@phosphor-icons/react";

export function ExplainabilityPanel({
  explainability,
  planText,
}: {
  explainability: Explainability;
  planText: string;
}) {
  const filterEntries = Object.entries(explainability.filters).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );

  const items = [
    { label: "Query plan", value: planText },
    { label: "Metric", value: explainability.metric },
    ...(explainability.dimension
      ? [{ label: "Dimension", value: explainability.dimension }]
      : []),
    { label: "Rows analyzed", value: String(explainability.rowCount) },
    {
      label: "Filters",
      value: filterEntries.length
        ? filterEntries
            .map(([key, value]) =>
              Array.isArray(value) ? `${key}: ${value.join(", ")}` : `${key}: ${value}`,
            )
            .join(" · ")
        : "None applied",
    },
  ];

  return (
    <div className="surface overflow-hidden rounded-2xl">
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-5 py-4">
        <MagnifyingGlass className="h-4 w-4 text-[var(--accent)]" weight="duotone" />
        <h4 className="text-sm font-semibold text-[var(--text-primary)]">Explainability</h4>
      </div>
      <dl className="grid gap-px bg-[var(--border-subtle)] sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="bg-[var(--bg-surface)] px-5 py-4">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <SlidersHorizontal className="h-3 w-3" />
              {item.label}
            </dt>
            <dd className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
