import AxeBuilder from "@axe-core/playwright";
import { API, expect, overflow, test, watch } from "./helpers";

const gif = { name: "p.gif", mimeType: "image/gif", buffer: Buffer.from("R0lGODlhAQABAAAAACw=", "base64") };
const usage = (left) => ({ available: true, photos: { limit: 10, left }, hours: 5 });

test("photo: shows what is left today and explains the limit", async ({ page, account }) => {
  expect(account.email).toBeTruthy();
  await page.route("**/api/ai/usage", (r) => r.fulfill({ json: usage(1) }));
  await page.route("**/api/recognize", (r) => r.fulfill({ status: 429, json: { detail: "x", code: "daily_user", limit: 10, hours: 5 } }));
  await page.goto("/photo");
  await expect(page.getByText("1 of 10 photos left today")).toBeVisible();
  await page.getByTestId("library").setInputFiles(gif);
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect(page.getByRole("alert")).toContainText("about 5 h");
  await page.getByRole("button", { name: "Enter it by hand" }).click();
  await expect(page).toHaveURL(/\/manual/);
});

test("a broken screen is reported once, without the message", async ({ page, account }) => {
  await account.start();
  const reports = [];
  page.on("request", (r) => r.url().endsWith("/api/client-errors") && reports.push(r.postDataJSON()));
  // the diary answers with a shape the screen cannot draw
  await page.route(`${API}/api/diary/2*`, (r) => r.fulfill({ json: { meals: 7 } }));
  await page.goto("/diary");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect.poll(() => reports.length).toBe(1);
  expect(Object.keys(reports[0]).sort()).toEqual(["at", "kind", "page"]);
  expect(reports[0]).toMatchObject({ kind: "TypeError", page: "/diary" });
  expect(reports[0].at).toMatch(/\.js:\d+:\d+$/);
});

test("summary: closed to everyone but the owner, and readable on a phone", async ({ page, account, request }) => {
  expect((await request.get(`${API}/api/insights`, { headers: account.headers })).status()).toBe(404);
  await page.goto("/insights");
  await expect(page).toHaveURL(/\/settings/);
  await expect(page.getByText("What we measure")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open summary" })).toHaveCount(0);

  const errors = watch(page);
  await page.route("**/api/me", async (r) => {
    const res = await r.fetch();
    const body = await res.json();
    await r.fulfill({ response: res, json: { ...body, user: { ...body.user, is_owner: true } } });
  });
  await page.route("**/api/insights", (r) => r.fulfill({ json: {
    accounts: 42, new_week: 5, deleted: 1, opened_week: 20, logged_week: 15, camp_week: 12,
    came_back: [{ name: "first_week", from_day: 1, to_day: 6, people: 12, back: 6 }, { name: "after_month", from_day: 30, to_day: 36, people: 0, back: 0 }],
    foods_week: { photo: 10, packaged: 20, manual: 30 }, ai: { today: 7, limit: 200, week: 40 },
    errors: [{ source: "server", kind: "RuntimeError", place: "GET /api/diary/{day} at routers/diary.py:10", n: 3, first_at: "2027-01-01T10:00:00", last_at: "2027-01-01T11:00:00" }],
  } }));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/settings");
  await page.getByRole("link", { name: "Open summary" }).click();
  await expect(page.getByText("6 of 12 (50%)")).toBeVisible();
  await expect(page.getByText("No data yet")).toBeVisible();
  expect(await overflow(page)).toBe(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  expect(errors).toEqual([]);
});
