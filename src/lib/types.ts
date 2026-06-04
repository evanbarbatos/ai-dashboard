export type OrderStatus =
  | "delivered"
  | "delayed"
  | "in_transit"
  | "exception"
  | "canceled";

export interface Order {
  client_id: string;
  order_id: string;
  order_date: string;
  delivery_date: string;
  carrier: string;
  origin_city: string;
  destination_city: string;
  status: OrderStatus;
  sku: string;
  product_category: string;
  quantity: number;
  unit_price_usd: number;
  order_value_usd: number;
  is_promo: number;
  promo_discount_pct: number;
  region: string;
  warehouse: string;
}

export interface DashboardKPIs {
  totalOrders: number;
  deliveredOrders: number;
  delayedOrders: number;
  onTimeDeliveryRate: number;
  averageDeliveryTimeDays: number;
}

export interface ChartPoint {
  label: string;
  value?: number;
  value2?: number;
}

export interface QueryFilters {
  status?: OrderStatus[];
  carrier?: string;
  sku?: string;
  region?: string;
  productCategory?: string;
  dateFrom?: string;
  dateTo?: string;
}

export type QueryMetric = "count" | "sum" | "avg" | "delay_rate";
export type QueryDimension =
  | "week"
  | "month"
  | "carrier"
  | "destination_city"
  | "status"
  | "sku"
  | "product_category"
  | "region";

export interface AnalyticsQueryPlan {
  tool: "analytics";
  metric: QueryMetric;
  field?: "quantity" | "order_value_usd" | "delivery_days";
  dimension?: QueryDimension;
  filters: QueryFilters;
  chartType: "bar" | "line" | "pie";
  interpretation: string;
}

export interface ForecastQueryPlan {
  tool: "forecast";
  sku: string;
  periods: number;
  interpretation: string;
}

export type QueryPlan = AnalyticsQueryPlan | ForecastQueryPlan;

export interface Explainability {
  filters: QueryFilters;
  metric: string;
  dimension?: string;
  queryPlan: string;
  rowCount: number;
}

export interface AnalyticsResult {
  answer: string;
  chart?: {
    type: "bar" | "line" | "pie";
    title: string;
    data: ChartPoint[];
    series?: { key: string; label: string }[];
  };
  table: Record<string, string | number>[];
  explainability: Explainability;
}

export interface ForecastResult {
  answer: string;
  chart: {
    type: "line";
    title: string;
    data: ChartPoint[];
    series: { key: string; label: string }[];
  };
  forecast: { period: string; quantity: number }[];
  inventoryRecommendation: string;
  methodology: string;
  explainability: Explainability;
}

export interface QueryResponse {
  plan: QueryPlan;
  result: AnalyticsResult | ForecastResult;
}
