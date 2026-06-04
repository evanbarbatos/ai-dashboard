import {
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { deliveryDays, isDelayed, isOnTime, loadOrders } from "./data";
import type {
  AnalyticsQueryPlan,
  AnalyticsResult,
  ChartPoint,
  DashboardKPIs,
  Order,
  QueryFilters,
} from "./types";

function applyFilters(orders: Order[], filters: QueryFilters): Order[] {
  return orders.filter((order) => {
    if (filters.status?.length && !filters.status.includes(order.status)) {
      return false;
    }
    if (filters.carrier && order.carrier !== filters.carrier) return false;
    if (filters.sku && order.sku !== filters.sku) return false;
    if (filters.region && order.region !== filters.region) return false;
    if (
      filters.productCategory &&
      order.product_category !== filters.productCategory
    ) {
      return false;
    }
    if (filters.dateFrom && order.order_date < filters.dateFrom) return false;
    if (filters.dateTo && order.order_date > filters.dateTo) return false;
    return true;
  });
}

function dimensionKey(order: Order, dimension: NonNullable<AnalyticsQueryPlan["dimension"]>): string {
  switch (dimension) {
    case "week":
      return format(startOfWeek(parseISO(order.order_date), { weekStartsOn: 1 }), "yyyy-MM-dd");
    case "month":
      return format(startOfMonth(parseISO(order.order_date)), "yyyy-MM");
    case "carrier":
      return order.carrier;
    case "destination_city":
      return order.destination_city;
    case "status":
      return order.status;
    case "sku":
      return order.sku;
    case "product_category":
      return order.product_category;
    case "region":
      return order.region;
  }
}

function aggregateMetric(orders: Order[], metric: AnalyticsQueryPlan["metric"], field?: AnalyticsQueryPlan["field"]): number {
  if (metric === "count") return orders.length;
  if (metric === "sum" && field && field !== "delivery_days") {
    return orders.reduce((sum, order) => sum + Number(order[field]), 0);
  }
  if (metric === "avg" && field === "delivery_days") {
    const values = orders
      .map((order) => deliveryDays(order))
      .filter((value): value is number => value !== null);
    return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }
  if (metric === "delay_rate") {
    const completed = orders.filter((order) => isOnTime(order) || isDelayed(order));
    if (!completed.length) return 0;
    return (completed.filter(isDelayed).length / completed.length) * 100;
  }
  return 0;
}

export function getDashboardKPIs(): DashboardKPIs {
  const orders = loadOrders();
  const delivered = orders.filter(isOnTime).length;
  const delayed = orders.filter(isDelayed).length;
  const completed = delivered + delayed;
  const deliveryTimes = orders
    .map((order) => deliveryDays(order))
    .filter((value): value is number => value !== null);

  return {
    totalOrders: orders.length,
    deliveredOrders: delivered,
    delayedOrders: delayed,
    onTimeDeliveryRate: completed ? (delivered / completed) * 100 : 0,
    averageDeliveryTimeDays: deliveryTimes.length
      ? deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length
      : 0,
  };
}

export function getOrderVolumeOverTime(): ChartPoint[] {
  const orders = loadOrders();
  const grouped = new Map<string, number>();

  for (const order of orders) {
    const key = format(startOfMonth(parseISO(order.order_date)), "yyyy-MM");
    grouped.set(key, (grouped.get(key) ?? 0) + 1);
  }

  return [...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, value]) => ({ label, value }));
}

export function getDeliveryPerformanceOverTime(): ChartPoint[] {
  const orders = loadOrders();
  const grouped = new Map<string, { onTime: number; delayed: number }>();

  for (const order of orders) {
    const key = format(startOfMonth(parseISO(order.order_date)), "yyyy-MM");
    const current = grouped.get(key) ?? { onTime: 0, delayed: 0 };
    if (isOnTime(order)) current.onTime += 1;
    if (isDelayed(order)) current.delayed += 1;
    grouped.set(key, current);
  }

  return [...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, counts]) => ({
      label,
      value: counts.onTime,
      value2: counts.delayed,
    }));
}

export function getCarrierBreakdown(): ChartPoint[] {
  const orders = loadOrders();
  const grouped = new Map<string, number>();

  for (const order of orders) {
    grouped.set(order.carrier, (grouped.get(order.carrier) ?? 0) + 1);
  }

  return [...grouped.entries()]
    .sort(([, a], [, b]) => b - a)
    .map(([label, value]) => ({ label, value }));
}

export function executeAnalyticsQuery(plan: AnalyticsQueryPlan): AnalyticsResult {
  const filtered = applyFilters(loadOrders(), plan.filters);
  const explainability = {
    filters: plan.filters,
    metric: plan.metric + (plan.field ? ` (${plan.field})` : ""),
    dimension: plan.dimension,
    queryPlan: plan.interpretation,
    rowCount: filtered.length,
  };

  if (plan.dimension) {
    const groups = new Map<string, Order[]>();
    for (const order of filtered) {
      const key = dimensionKey(order, plan.dimension);
      const bucket = groups.get(key) ?? [];
      bucket.push(order);
      groups.set(key, bucket);
    }

    const data: ChartPoint[] = [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, groupOrders]) => ({
        label,
        value:
          plan.metric === "delay_rate"
            ? Number(aggregateMetric(groupOrders, plan.metric, plan.field).toFixed(2))
            : aggregateMetric(groupOrders, plan.metric, plan.field),
      }));

    const total = aggregateMetric(filtered, plan.metric, plan.field);
    const answer =
      plan.metric === "delay_rate" && !plan.dimension
        ? `${total.toFixed(1)}% delay rate across ${filtered.length} orders.`
        : plan.metric === "count"
          ? `${filtered.length} orders match the query.`
          : `Aggregated ${plan.metric} = ${Number(total.toFixed(2))} across ${filtered.length} orders.`;

    const table = data.map((point) => ({
      dimension: point.label,
      value: point.value ?? 0,
    }));

    if (plan.metric === "delay_rate" && plan.dimension === "carrier") {
      const top = [...data].sort((a, b) => (b.value ?? 0) - (a.value ?? 0))[0];
      return {
        answer: top
          ? `${top.label} has the highest delay rate at ${top.value}%.`
          : answer,
        chart: {
          type: plan.chartType,
          title: "Delay Rate by Carrier",
          data,
        },
        table,
        explainability,
      };
    }

    return {
      answer,
      chart: {
        type: plan.chartType,
        title: plan.interpretation,
        data,
      },
      table,
      explainability,
    };
  }

  const value = aggregateMetric(filtered, plan.metric, plan.field);
  const answer =
    plan.metric === "count"
      ? `${filtered.length} orders match the filters.`
      : plan.metric === "delay_rate"
        ? `Delay rate is ${value.toFixed(1)}% across ${filtered.length} orders.`
        : plan.metric === "avg"
          ? `Average ${plan.field ?? "value"} is ${value.toFixed(2)}.`
          : `Total ${plan.field ?? "value"} is ${value.toFixed(2)}.`;

  return {
    answer,
    table: filtered.slice(0, 25).map((order) => ({
      order_id: order.order_id,
      order_date: order.order_date,
      carrier: order.carrier,
      status: order.status,
      destination_city: order.destination_city,
      quantity: order.quantity,
    })),
    explainability,
  };
}

export function defaultLastNMonthsFilter(months: number): QueryFilters {
  const orders = loadOrders();
  const maxDate = orders.reduce(
    (max, order) => (order.order_date > max ? order.order_date : max),
    orders[0]?.order_date ?? "2025-12-30",
  );
  const from = format(subMonths(parseISO(maxDate), months), "yyyy-MM-dd");
  return { dateFrom: from, dateTo: maxDate };
}
