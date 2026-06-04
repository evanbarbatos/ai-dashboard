"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartPoint } from "@/lib/types";

const PALETTE = [
  "var(--chart-primary)",
  "var(--chart-secondary)",
  "#60a5fa",
  "#a78bfa",
  "#fb7185",
  "#4ade80",
];

const tooltipStyle = {
  backgroundColor: "var(--bg-elevated)",
  border: "1px solid var(--border-strong)",
  borderRadius: "12px",
  boxShadow: "0 12px 40px var(--shadow-color)",
  color: "var(--text-primary)",
  fontSize: "12px",
  padding: "10px 14px",
};

interface DynamicChartProps {
  type: "bar" | "line" | "pie";
  title: string;
  subtitle?: string;
  data: ChartPoint[];
  series?: { key: string; label: string }[];
}

export function DynamicChart({ type, title, subtitle, data, series }: DynamicChartProps) {
  if (!data.length) {
    return (
      <div className="surface flex h-80 items-center justify-center rounded-2xl p-6 text-sm text-[var(--text-muted)]">
        No data available for this chart.
      </div>
    );
  }

  return (
    <div className="surface-elevated rounded-2xl p-6">
      <div className="mb-6">
        <h3 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">{title}</h3>
        {subtitle ? (
          <p className="mt-1 text-xs text-[var(--text-muted)]">{subtitle}</p>
        ) : null}
      </div>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          {type === "pie" ? (
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={88}
                paddingAngle={2}
                stroke="transparent"
              >
                {data.map((_, index) => (
                  <Cell key={index} fill={PALETTE[index % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend
                wrapperStyle={{ fontSize: "12px", color: "var(--text-secondary)" }}
              />
            </PieChart>
          ) : type === "line" ? (
            <LineChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "12px", color: "var(--text-secondary)" }} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--chart-primary)"
                name={series?.[0]?.label ?? "Value"}
                strokeWidth={2.5}
                dot={false}
                connectNulls
                activeDot={{ r: 4, fill: "var(--chart-primary)" }}
              />
              {series?.[1] && (
                <Line
                  type="monotone"
                  dataKey="value2"
                  stroke="var(--chart-secondary)"
                  name={series[1].label}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                  connectNulls
                />
              )}
            </LineChart>
          ) : (
            <BarChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(45,212,191,0.06)" }} />
              <Legend wrapperStyle={{ fontSize: "12px", color: "var(--text-secondary)" }} />
              <Bar
                dataKey="value"
                fill="var(--chart-primary)"
                name={series?.[0]?.label ?? "Value"}
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
              {series?.[1] && (
                <Bar
                  dataKey="value2"
                  fill="var(--chart-secondary)"
                  name={series[1].label}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                />
              )}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
