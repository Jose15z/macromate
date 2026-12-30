import { API, expect, test } from "./helpers";
import { test as plain } from "@playwright/test";

plain("sign up, sign out and come back through the new pages", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mm_lang", "en"));
  const email = `auth-${Date.now()}-${process.pid}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Email").fill(email);
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("e2e-only-password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome to your camp");

  await page.evaluate(() => localStorage.removeItem("mm_token"));
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("e2e-only-password");
  await page.keyboard.press("Enter");
  await expect(page.locator(".start-card")).toBeVisible();
});

plain("the scenery behind the form can't take focus, and the language can change", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator(".auth-scene .companion")).toBeAttached();
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement.closest(".auth-scene")))).toBe(false);
  }
  await page.getByRole("button", { name: "Cambiar a español" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hola de nuevo");
});

test("treats, the cook's pick and gifts work from the screen", async ({ page, account, request }) => {
  await account.start();
  const state = async () => (await request.get(`${API}/api/game/state?tz=0`, { headers: account.headers })).json();
  await page.goto("/collection/mosslet");
  await page.getByRole("button", { name: "Give strawberry" }).click();
  await expect.poll(async () => (await state()).items.strawberry).toBe(2);

  await page.goto("/kitchen");
  await page.getByRole("button", { name: "Cook for me" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cook", exact: true }).click();
  await expect.poll(async () => Object.keys((await state()).recipes).length).toBe(1);

  for (const n of [1, 2, 3]) await account.log(`Meal ${n}`);
  await expect.poll(async () => (await state()).week.energy).toBeGreaterThanOrEqual(500);
  const before = (await state()).coins;
  await page.goto("/week");
  await page.getByRole("button", { name: /Collect \d+ acorns/ }).click();
  await expect.poll(async () => (await state()).coins).toBeGreaterThan(before);
  await expect(page.getByText("Collected").first()).toBeVisible();
});
