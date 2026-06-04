import fs from "fs";
import path from "path";
import Papa from "papaparse";
import { differenceInCalendarDays, parseISO } from "date-fns";
import type { Order } from "./types";

let cachedOrders: Order[] | null = null;

function parseOrder(row: Record<string, string>): Order {
  return {
    client_id: row.client_id,
    order_id: row.order_id,
    order_date: row.order_date,
    delivery_date: row.delivery_date ?? "",
    carrier: row.carrier,
    origin_city: row.origin_city,
    destination_city: row.destination_city,
    status: row.status as Order["status"],
    sku: row.sku,
    product_category: row.product_category,
    quantity: Number(row.quantity),
    unit_price_usd: Number(row.unit_price_usd),
    order_value_usd: Number(row.order_value_usd),
    is_promo: Number(row.is_promo),
    promo_discount_pct: Number(row.promo_discount_pct),
    region: row.region,
    warehouse: row.warehouse,
  };
}

export function loadOrders(): Order[] {
  if (cachedOrders) return cachedOrders;

  const csvPath = path.join(process.cwd(), "mock_logistics_data.csv");
  const csv = fs.readFileSync(csvPath, "utf-8");
  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: true,
  });

  cachedOrders = parsed.data.map(parseOrder);
  return cachedOrders;
}

export function deliveryDays(order: Order): number | null {
  if (!order.delivery_date || !order.order_date) return null;
  return differenceInCalendarDays(
    parseISO(order.delivery_date),
    parseISO(order.order_date),
  );
}

export function isOnTime(order: Order): boolean {
  return order.status === "delivered";
}

export function isDelayed(order: Order): boolean {
  return order.status === "delayed";
}
