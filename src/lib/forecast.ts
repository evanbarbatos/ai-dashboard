import { addMonths, format, parseISO, startOfMonth } from "date-fns";
import { loadOrders } from "./data";
import type { ChartPoint, ForecastQueryPlan, ForecastResult } from "./types";

function monthlyDemandForSku(sku: string): { period: string; quantity: number }[] {
  const orders = loadOrders().filter((order) => order.sku === sku);
  const grouped = new Map<string, number>();

  for (const order of orders) {
    const key = format(startOfMonth(parseISO(order.order_date)), "yyyy-MM");
    grouped.set(key, (grouped.get(key) ?? 0) + order.quantity);
  }

  return [...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, quantity]) => ({ period, quantity }));
}

function linearRegression(points: { x: number; y: number }[]): { slope: number; intercept: number } {
  const n = points.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: points[0].y };

  const sumX = points.reduce((sum, point) => sum + point.x, 0);
  const sumY = points.reduce((sum, point) => sum + point.y, 0);
  const sumXY = points.reduce((sum, point) => sum + point.x * point.y, 0);
  const sumXX = points.reduce((sum, point) => sum + point.x * point.x, 0);
  const denominator = n * sumXX - sumX * sumX;

  if (denominator === 0) {
    return { slope: 0, intercept: sumY / n };
  }

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

export function executeForecastQuery(plan: ForecastQueryPlan): ForecastResult {
  const history = monthlyDemandForSku(plan.sku);

  if (!history.length) {
    throw new Error(`No historical orders found for SKU ${plan.sku}.`);
  }

  const points = history.map((entry, index) => ({ x: index, y: entry.quantity }));
  const { slope, intercept } = linearRegression(points);
  const avgDemand =
    history.reduce((sum, entry) => sum + entry.quantity, 0) / history.length;

  const lastPeriod = history[history.length - 1].period;
  const forecast = Array.from({ length: plan.periods }, (_, index) => {
    const futureDate = addMonths(parseISO(`${lastPeriod}-01`), index + 1);
    const period = format(futureDate, "yyyy-MM");
    const projected = Math.max(0, Math.round(intercept + slope * (points.length + index)));
    return { period, quantity: projected };
  });

  const chartData: ChartPoint[] = history.map((entry, index) => ({
    label: entry.period,
    value: entry.quantity,
    value2: index === history.length - 1 ? entry.quantity : undefined,
  }));

  chartData.push(
    ...forecast.map((entry) => ({
      label: entry.period,
      value2: entry.quantity,
    })),
  );

  const projectedTotal = forecast.reduce((sum, entry) => sum + entry.quantity, 0);
  const safetyStock = Math.ceil(avgDemand * 0.2);
  const inventoryRecommendation = `Plan for ${projectedTotal} units over the next ${plan.periods} months, plus ${safetyStock} units safety stock (20% of average monthly demand).`;

  return {
    answer: `Forecast for ${plan.sku}: average monthly demand is ${avgDemand.toFixed(1)} units; projected total demand over ${plan.periods} months is ${projectedTotal} units.`,
    chart: {
      type: "line",
      title: `Demand Forecast for ${plan.sku}`,
      data: chartData,
      series: [
        { key: "value", label: "Historical" },
        { key: "value2", label: "Forecast" },
      ],
    },
    forecast,
    inventoryRecommendation,
    methodology:
      "Linear regression on monthly order quantities, with non-negative rounding. Safety stock uses 20% of historical average monthly demand.",
    explainability: {
      filters: { sku: plan.sku },
      metric: "quantity (monthly sum)",
      dimension: "month",
      queryPlan: plan.interpretation,
      rowCount: history.length,
    },
  };
}

export function listAvailableSkus(limit = 20): string[] {
  const counts = new Map<string, number>();
  for (const order of loadOrders()) {
    counts.set(order.sku, (counts.get(order.sku) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([sku]) => sku);
}
