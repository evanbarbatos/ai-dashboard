import { test, expect } from "@playwright/test";

test.describe("Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Fleet performance" })).toBeVisible();
  });

  test("displays all required KPIs", async ({ page }) => {
    const kpis = page.locator("main").getByRole("paragraph");
    await expect(kpis.filter({ hasText: /^Total orders$/ })).toBeVisible();
    await expect(kpis.filter({ hasText: /^Delivered$/ })).toBeVisible();
    await expect(kpis.filter({ hasText: /^Delayed$/ })).toBeVisible();
    await expect(kpis.filter({ hasText: /^On-time rate$/ })).toBeVisible();
    await expect(kpis.filter({ hasText: /^Avg delivery$/ })).toBeVisible();
  });

  test("shows order count from dataset", async ({ page }) => {
    await expect(page.getByText("400", { exact: true }).first()).toBeVisible();
  });

  test("renders required charts", async ({ page }) => {
    await expect(page.getByText("Order volume")).toBeVisible();
    await expect(page.getByText("Carrier mix")).toBeVisible();
    await expect(page.getByText("Delivery performance")).toBeVisible();
  });

  test("can sign out", async ({ page }) => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
