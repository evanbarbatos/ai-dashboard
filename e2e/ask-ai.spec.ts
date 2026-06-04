import { test, expect } from "@playwright/test";

test.describe("Ask AI — Analytics Query Tool", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ask AI" }).click();
    await expect(page.getByRole("heading", { name: "Natural language analytics" })).toBeVisible();
  });

  test("answers carrier delay rate question with chart and explainability", async ({ page }) => {
    await page.getByLabel("Ask a business question").fill(
      "Which carrier has the highest delay rate?",
    );
    await page.getByRole("button", { name: "Ask", exact: true }).click();

    await expect(page.getByText("Computed answer")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("GLS has the highest delay rate at 28.57%.")).toBeVisible();
    await expect(page.locator("h4", { hasText: "Explainability" })).toBeVisible();
    await expect(page.getByText("delay_rate")).toBeVisible();
  });

  test("runs example delayed orders by week query", async ({ page }) => {
    await page.getByRole("button", {
      name: "Show delayed orders by week for the last 3 months",
    }).click();

    await expect(page.getByText("Computed answer")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("h4", { hasText: "Explainability" })).toBeVisible();
  });

  test("runs forecast query with methodology", async ({ page }) => {
    await page.getByRole("button", {
      name: "Predict demand for CRAYON-0008 for the next 4 months",
    }).click();

    await expect(page.getByText("Computed answer")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Methodology")).toBeVisible();
    await expect(page.getByText("Inventory recommendation")).toBeVisible();
  });
});
