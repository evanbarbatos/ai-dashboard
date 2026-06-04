import { test, expect } from "@playwright/test";

const username = process.env.AUTH_DEFAULT_USER ?? "demo";
const password = process.env.AUTH_DEFAULT_PASSWORD ?? "spaceship2025";

test.describe("API — system flow verification", () => {
  test("dashboard API requires authentication", async ({ request }) => {
    const response = await request.get("/api/dashboard");
    expect(response.status()).toBe(401);
  });

  test("dashboard API returns KPIs with Basic Auth", async ({ request }) => {
    const response = await request.get("/api/dashboard", {
      headers: {
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.kpis.totalOrders).toBe(400);
    expect(data.kpis.deliveredOrders).toBeGreaterThan(0);
    expect(data.charts.orderVolume.length).toBeGreaterThan(0);
  });

  test("query API follows User Question → Tool → Computation → Result flow", async ({
    request,
  }) => {
    const response = await request.post("/api/query", {
      headers: {
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      data: {
        question: "Which carrier has the highest delay rate?",
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();

    // Tool selection + structured input
    expect(data.plan.tool).toBe("analytics");
    expect(data.plan.metric).toBe("delay_rate");
    expect(data.plan.dimension).toBe("carrier");

    // Computation + result
    expect(data.result.answer).toMatch(/delay rate/i);

    // Explanation
    expect(data.result.explainability.metric).toContain("delay_rate");
    expect(data.result.explainability.dimension).toBe("carrier");

    // Visualization
    expect(data.result.chart.type).toBe("bar");
    expect(data.result.chart.data.length).toBeGreaterThan(0);
  });

  test("forecast tool returns required fields", async ({ request }) => {
    const response = await request.post("/api/query", {
      headers: {
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      data: {
        question: "Predict demand for CRAYON-0008 for the next 4 months",
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();

    expect(data.plan.tool).toBe("forecast");
    expect(data.plan.sku).toBe("CRAYON-0008");
    expect(data.result.forecast).toHaveLength(4);
    expect(data.result.inventoryRecommendation).toBeTruthy();
    expect(data.result.methodology).toBeTruthy();
    expect(data.result.chart.type).toBe("line");
  });
});
