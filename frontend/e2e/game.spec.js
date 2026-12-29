import { API, expect, test, watch } from "./helpers";

test("first visit: choose a friend and arrive at camp", async ({ page, account }) => {
  const errors = watch(page);
  expect(account.email).toBeTruthy();
  await page.goto("/");
  await page.getByRole("button", { name: "Next" }).or(page.locator(".start-card .btn.primary")).first().click();
  await page.locator(".starter").nth(1).click();
  await page.locator("#nick").fill("Miso");
  await page.locator(".start-card button[type=submit]").click();
  await expect(page.locator(".scene .companion")).toBeVisible();
  expect(errors).toEqual([]);
});

test("onboarding can be skipped and leaves a plain tracker", async ({ page, account }) => {
  expect(account.email).toBeTruthy();
  await page.goto("/");
  await page.locator(".start-card .btn.ghost").click();
  await expect(page.locator(".scene")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("petting a creature answers and cannot be farmed", async ({ page, account, request }) => {
  await account.start();
  await page.goto("/?hour=11");
  const friend = page.locator(".scene .actor").first();
  await friend.click();
  await expect(page.locator(".burst").first()).toBeAttached();
  const state = async () => (await request.get(`${API}/api/game/state?tz=0`, { headers: account.headers })).json();
  await expect.poll(async () => (await state()).creatures.some((c) => c.friendship > 0)).toBe(true);
  const id = (await state()).creatures[0].id;
  for (let i = 0; i < 25; i++) await request.post(`${API}/api/game/creatures/${id}/pet?tz=0`, { headers: account.headers });
  const a = (await state()).creatures.find((c) => c.id === id).friendship;
  await request.post(`${API}/api/game/creatures/${id}/pet?tz=0`, { headers: account.headers });
  expect((await state()).creatures.find((c) => c.id === id).friendship).toBe(a);
});

test("rewards do not depend on how much was eaten", async ({ account, request }) => {
  await account.start();
  const xp = async () => (await (await request.get(`${API}/api/game/state?tz=0`, { headers: account.headers })).json()).xp;
  const zero = await xp();
  await account.log("Small", { kcal_100g: 10 });
  const small = (await xp()) - zero;
  await account.log("Large", { kcal_100g: 900 });
  const large = (await xp()) - zero - small;
  // the first meal can also complete a first-time goal, so big must not beat small
  expect(large).toBeLessThanOrEqual(small);
});

test("the camp can be started over without touching the diary", async ({ page, account, request }) => {
  await account.start();
  await account.log("Keep me");
  await page.goto("/settings#camp");
  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Start over" }).click();
  await expect.poll(async () => (await (await request.get(`${API}/api/game/state?tz=0`, { headers: account.headers })).json()).started).toBe(false);
  await page.goto("/diary");
  await expect(page.getByText("Keep me")).toBeVisible();
});

test("every minigame opens and starts", async ({ page, account }) => {
  const errors = watch(page);
  await account.start();
  await page.goto("/games");
  const cards = page.locator("main button.btn.primary, main .game-card button");
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBe(3);
  for (let i = 0; i < 3; i++) {
    await page.goto("/games");
    await cards.nth(i).click();
    await page.waitForTimeout(800);
    await expect(page.locator("main")).toBeVisible();
  }
  expect(errors).toEqual([]);
});
