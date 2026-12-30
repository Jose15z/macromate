import AxeBuilder from "@axe-core/playwright";
import { expect, overflow, test, watch } from "./helpers";

const PAGES = ["/", "/today", "/diary", "/add", "/photo", "/manual", "/trends", "/nutrition", "/recipes", "/settings", "/menu", "/collection", "/collection/mosslet", "/album", "/week", "/team", "/kitchen", "/shop", "/decorate", "/travel", "/quests", "/profile", "/learn", "/games"];

const half = Math.ceil(PAGES.length / 2);
const PARTS = [PAGES.slice(0, half), PAGES.slice(half)];
const WIDTHS = [[320, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];

for (const theme of ["light", "dark"])
  for (const [i, part] of PARTS.entries())
    test(`no accessibility violations, ${theme} ${i + 1}`, async ({ page, account }) => {
      test.setTimeout(90_000);
      await account.start();
      await account.log("Rice");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript((t) => localStorage.setItem("mm_theme", t), theme);
      const found = [];
      for (const path of part) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        for (const v of violations) found.push(`${path} ${v.id}: ${v.nodes.slice(0, 3).map((x) => `${x.target} ${(x.any[0]?.message || "").slice(0, 140)}`).join(" | ")}`);
      }
      expect(found).toEqual([]);
    });

const SIGNED_OUT = ["/login", "/register", "/forgot", "/reset?token=x"];
for (const theme of ["light", "dark"])
  test(`signed-out pages: accessible and never wider than the screen, ${theme}`, async ({ page }) => {
    test.setTimeout(60_000);
    const errors = watch(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("mm_theme", t), theme);
    const bad = [];
    for (const path of SIGNED_OUT) {
      await page.goto(path);
      await expect(page.locator(".auth-scene .companion")).toBeAttached();
      for (const [w, h] of WIDTHS) {
        await page.setViewportSize({ width: w, height: h });
        const o = await overflow(page);
        if (o > 0) bad.push(`${path} ${w}px +${o}`);
      }
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      for (const v of violations) bad.push(`${path} ${v.id}: ${v.nodes.slice(0, 3).map((x) => x.target).join(" | ")}`);
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });

for (const [w, h] of WIDTHS)
  test(`no sideways scrolling or errors at ${w}px`, async ({ page, account }) => {
    test.setTimeout(90_000);
    const errors = watch(page);
    await account.start();
    await account.log("A food with quite a long name, as they often come on labels");
    await page.setViewportSize({ width: w, height: h });
    const bad = [];
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const o = await overflow(page);
      if (o > 0) bad.push(`${path} +${o}`);
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });

test("reduced motion stops the camp from moving", async ({ page, account }) => {
  await account.start();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?hour=11");
  await expect(page.locator(".scene .actor").first()).toBeVisible();
  const at = () => page.locator(".scene .actor").evaluateAll((els) => els.map((e) => e.style.transform));
  const before = await at();
  await page.waitForTimeout(2500);
  expect(await at()).toEqual(before);
});

test("runs under the production content policy with nothing blocked", async ({ page, account }) => {
  const errors = watch(page);
  await account.start();
  const response = await page.goto("/");
  expect(response.headers()["content-security-policy"]).toContain("font-src 'self'");
  for (const path of ["/", "/diary", "/photo", "/settings"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(errors).toEqual([]);
});
