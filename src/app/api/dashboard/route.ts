import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  getCarrierBreakdown,
  getDashboardKPIs,
  getDeliveryPerformanceOverTime,
  getOrderVolumeOverTime,
} from "@/lib/analytics";

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  return NextResponse.json({
    kpis: getDashboardKPIs(),
    charts: {
      orderVolume: getOrderVolumeOverTime(),
      deliveryPerformance: getDeliveryPerformanceOverTime(),
      carrierBreakdown: getCarrierBreakdown(),
    },
  });
}
