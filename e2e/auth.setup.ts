import { test as setup, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

const authFile = path.join(__dirname, ".auth/user.json");
const username = process.env.AUTH_DEFAULT_USER ?? "demo";
const password = process.env.AUTH_DEFAULT_PASSWORD ?? "spaceship2025";

setup("authenticate", async ({ page }) => {
  fs.mkdirSync(path.dirname(authFile), { recursive: true });

  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { name: "Fleet performance" })).toBeVisible();

  await page.context().storageState({ path: authFile });
});
