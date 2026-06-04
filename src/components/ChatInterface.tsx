"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  Brain,
  CircleNotch,
  Lightbulb,
  Package,
  Sparkle,
} from "@phosphor-icons/react";
import { DynamicChart } from "@/components/DynamicChart";
import { ExplainabilityPanel } from "@/components/ExplainabilityPanel";
import type { QueryResponse } from "@/lib/types";

const EXAMPLES = [
  "Show delayed orders by week for the last 3 months",
  "Which carrier has the highest delay rate?",
  "How many orders were delivered late last month?",
  "Predict demand for CRAYON-0008 for the next 4 months",
];

export function ChatInterface() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submitQuestion(input = question) {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ question: input }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const result = response?.result;
  const isForecast = result && "forecast" in result;

  return (
    <div className="space-y-6">
      <div className="surface-elevated overflow-hidden rounded-2xl">
        <div className="border-b border-[var(--border-subtle)] px-6 py-5">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-[var(--accent)]" weight="duotone" />
            <label htmlFor="question" className="text-sm font-semibold text-[var(--text-primary)]">
              Ask a business question
            </label>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            The AI interprets your question, selects the right tool, and returns computed results.
          </p>
        </div>

        <div className="p-6">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && !loading && submitQuestion()}
              placeholder="Which carrier has the highest delay rate?"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors duration-200 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-glow)]"
            />
            <button
              type="button"
              onClick={() => submitQuestion()}
              disabled={loading || !question.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--bg-base)] transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]"
            >
              {loading ? (
                <>
                  <CircleNotch className="h-4 w-4 animate-spin" />
                  Analyzing
                </>
              ) : (
                <>
                  Ask
                  <ArrowRight className="h-4 w-4" weight="bold" />
                </>
              )}
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  setQuestion(example);
                  submitQuestion(example);
                }}
                disabled={loading}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-left text-xs leading-snug text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {error ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border border-[var(--danger)]/30 bg-[var(--danger-dim)] px-5 py-4 text-sm text-[var(--danger)]"
          >
            {error}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {result ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-5"
          >
            <div className="relative overflow-hidden rounded-2xl border border-[var(--accent-glow)] bg-[var(--accent-dim)] p-6">
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[var(--accent)] opacity-10 blur-3xl" />
              <div className="relative flex gap-3">
                <Sparkle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" weight="duotone" />
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--accent)]">
                    Computed answer
                  </p>
                  <p className="mt-2 text-base leading-relaxed text-[var(--text-primary)]">
                    {result.answer}
                  </p>
                </div>
              </div>
            </div>

            {isForecast ? (
              <>
                <DynamicChart
                  type="line"
                  title={result.chart.title}
                  data={result.chart.data}
                  series={result.chart.series}
                />
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="surface rounded-2xl p-5">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[var(--warning)]" weight="duotone" />
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        Inventory recommendation
                      </h4>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {result.inventoryRecommendation}
                    </p>
                  </div>
                  <div className="surface rounded-2xl p-5">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-[var(--accent)]" weight="duotone" />
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        Methodology
                      </h4>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {result.methodology}
                    </p>
                  </div>
                </div>
              </>
            ) : result.chart ? (
              <DynamicChart
                type={result.chart.type}
                title={result.chart.title}
                data={result.chart.data}
                series={result.chart.series}
              />
            ) : null}

            <ExplainabilityPanel
              explainability={result.explainability}
              planText={response.plan.interpretation}
            />

            {"table" in result && result.table.length ? (
              <div className="surface overflow-hidden rounded-2xl">
                <div className="border-b border-[var(--border-subtle)] px-5 py-4">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    Underlying data
                  </h4>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    First {Math.min(10, result.table.length)} rows returned by the query
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        {Object.keys(result.table[0]).map((key) => (
                          <th
                            key={key}
                            className="px-5 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]"
                          >
                            {key.replace(/_/g, " ")}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.table.slice(0, 10).map((row, index) => (
                        <tr
                          key={index}
                          className="border-b border-[var(--border-subtle)] transition-colors hover:bg-[var(--bg-hover)]"
                        >
                          {Object.values(row).map((value, cellIndex) => (
                            <td
                              key={cellIndex}
                              className="tabular-nums px-5 py-3 font-mono text-xs text-[var(--text-secondary)]"
                            >
                              {value}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
