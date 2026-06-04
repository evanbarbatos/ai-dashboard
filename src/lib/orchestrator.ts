import OpenAI from "openai";
import { format, subMonths } from "date-fns";
import { defaultLastNMonthsFilter, executeAnalyticsQuery } from "./analytics";
import { executeForecastQuery, listAvailableSkus } from "./forecast";
import { loadOrders } from "./data";
import type {
  AnalyticsQueryPlan,
  ForecastQueryPlan,
  QueryPlan,
  QueryResponse,
} from "./types";

const analyticsToolSchema = {
  type: "function" as const,
  function: {
    name: "run_analytics_query",
    description: "Run structured analytics on logistics orders",
    parameters: {
      type: "object",
      properties: {
        metric: {
          type: "string",
          enum: ["count", "sum", "avg", "delay_rate"],
        },
        field: {
          type: "string",
          enum: ["quantity", "order_value_usd", "delivery_days"],
        },
        dimension: {
          type: "string",
          enum: [
            "week",
            "month",
            "carrier",
            "destination_city",
            "status",
            "sku",
            "product_category",
            "region",
          ],
        },
        filters: {
          type: "object",
          properties: {
            status: { type: "array", items: { type: "string" } },
            carrier: { type: "string" },
            sku: { type: "string" },
            region: { type: "string" },
            productCategory: { type: "string" },
            dateFrom: { type: "string" },
            dateTo: { type: "string" },
          },
        },
        chartType: { type: "string", enum: ["bar", "line", "pie"] },
        interpretation: { type: "string" },
      },
      required: ["metric", "filters", "chartType", "interpretation"],
    },
  },
};

const forecastToolSchema = {
  type: "function" as const,
  function: {
    name: "run_forecast_query",
    description: "Forecast future demand for a SKU",
    parameters: {
      type: "object",
      properties: {
        sku: { type: "string" },
        periods: { type: "number" },
        interpretation: { type: "string" },
      },
      required: ["sku", "periods", "interpretation"],
    },
  },
};

function extractSku(question: string): string | null {
  const match = question.match(/\b([A-Z]+-\d{4})\b/i);
  return match ? match[1].toUpperCase() : null;
}

function extractMonths(question: string): number {
  const match = question.match(/(\d+)\s*months?/i);
  return match ? Number(match[1]) : 3;
}

function ruleBasedPlan(question: string): QueryPlan {
  const lower = question.toLowerCase();
  const filters = defaultLastNMonthsFilter(3);

  if (
    lower.includes("predict") ||
    lower.includes("forecast") ||
    lower.includes("inventory") ||
    lower.includes("demand")
  ) {
    const sku = extractSku(question) ?? listAvailableSkus(1)[0];
    const periods = extractMonths(question) || 4;
    return {
      tool: "forecast",
      sku,
      periods,
      interpretation: `Forecast demand for SKU ${sku} over ${periods} months`,
    };
  }

  if (lower.includes("delay rate") && lower.includes("carrier")) {
    return {
      tool: "analytics",
      metric: "delay_rate",
      dimension: "carrier",
      filters: {},
      chartType: "bar",
      interpretation: "Delay rate by carrier",
    };
  }

  if (lower.includes("delayed") && (lower.includes("week") || lower.includes("by week"))) {
    return {
      tool: "analytics",
      metric: "count",
      dimension: "week",
      filters: { ...filters, status: ["delayed"] },
      chartType: "line",
      interpretation: "Delayed orders grouped by week for the last 3 months",
    };
  }

  if (lower.includes("late last month") || lower.includes("delivered late")) {
    const orders = loadOrders();
    const maxDate = orders.reduce(
      (max, order) => (order.order_date > max ? order.order_date : max),
      orders[0].order_date,
    );
    const lastMonthStart = format(subMonths(new Date(maxDate), 1), "yyyy-MM-dd");
    const lastMonthEnd = maxDate;
    return {
      tool: "analytics",
      metric: "count",
      filters: {
        status: ["delayed"],
        dateFrom: lastMonthStart,
        dateTo: lastMonthEnd,
      },
      chartType: "bar",
      interpretation: "Delayed orders in the most recent month of data",
    };
  }

  if (lower.includes("carrier")) {
    return {
      tool: "analytics",
      metric: "count",
      dimension: "carrier",
      filters: {},
      chartType: "bar",
      interpretation: "Order volume by carrier",
    };
  }

  if (lower.includes("destination")) {
    return {
      tool: "analytics",
      metric: "count",
      dimension: "destination_city",
      filters: {},
      chartType: "bar",
      interpretation: "Order volume by destination",
    };
  }

  return {
    tool: "analytics",
    metric: "count",
    dimension: "month",
    filters: {},
    chartType: "line",
    interpretation: "Order volume over time",
  };
}

async function aiPlan(question: string): Promise<QueryPlan | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const client = new OpenAI({ apiKey });
  const response = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You orchestrate logistics analytics. Never answer from memory. Choose exactly one tool and provide structured parameters. SKUs look like CRAYON-0008.",
      },
      { role: "user", content: question },
    ],
    tools: [analyticsToolSchema, forecastToolSchema],
    tool_choice: "required",
  });

  const toolCall = response.choices[0]?.message?.tool_calls?.[0];
  if (!toolCall || toolCall.type !== "function" || !toolCall.function.arguments) {
    return null;
  }

  const args = JSON.parse(toolCall.function.arguments);
  if (toolCall.function.name === "run_forecast_query") {
    return {
      tool: "forecast",
      sku: args.sku,
      periods: args.periods ?? 4,
      interpretation: args.interpretation ?? question,
    } satisfies ForecastQueryPlan;
  }

  return {
    tool: "analytics",
    metric: args.metric,
    field: args.field,
    dimension: args.dimension,
    filters: args.filters ?? {},
    chartType: args.chartType ?? "bar",
    interpretation: args.interpretation ?? question,
  } satisfies AnalyticsQueryPlan;
}

export async function runQuery(question: string): Promise<QueryResponse> {
  const plan = (await aiPlan(question)) ?? ruleBasedPlan(question);

  if (plan.tool === "forecast") {
    return { plan, result: executeForecastQuery(plan) };
  }

  return { plan, result: executeAnalyticsQuery(plan) };
}
