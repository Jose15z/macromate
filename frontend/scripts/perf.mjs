/* Page speed on a throttled phone: node scripts/perf.mjs URL TOKEN
   4x slower CPU and 4G-like network, one cold load per page. Reads the
   browser's own LCP, CLS and event timings, then counts camp frames. */
import { chromium } from "@playwright/test";
import process from "node:process";

const [base, token] = process.argv.slice(2);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
const rows = await Promise.resolve().then(async () => {
  const out = [];
  for (const path of ["/", "/diary", "/add", "/today", "/login"]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.addInitScript((t) => {
      if (t) localStorage.setItem("mm_token", t);
      window.__v = { lcp: 0, cls: 0, inp: 0 };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__v.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__v.cls += e.value))).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => e.interactionId && (window.__v.inp = Math.max(window.__v.inp, e.duration)))).observe({ type: "event", buffered: true, durationThreshold: 16 });
    }, path === "/login" ? "" : token);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 4e6 / 8 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    let bytes = 0;
    cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    const fps = path !== "/" ? null : await page.evaluate(() => new Promise((done) => {
      let n = 0;
      const t0 = performance.now();
      const tick = () => (++n, performance.now() - t0 > 4000 ? done(Math.round((n / (performance.now() - t0)) * 1000)) : requestAnimationFrame(tick));
      requestAnimationFrame(tick);
    }));
    if (path === "/") await page.locator(".scene .actor").first().click();
    else if (path === "/diary") await page.locator(".entry-more button").first().click().catch(() => {});
    else await page.mouse.click(200, 300);
    await page.waitForTimeout(600);
    const v = await page.evaluate(() => window.__v);
    out.push({ path, lcp_ms: Math.round(v.lcp), cls: +v.cls.toFixed(3), slowest_interaction_ms: v.inp, transferred_kB: Math.round(bytes / 1024), fps });
    await ctx.close();
  }
  return out;
});
console.table(rows);
await browser.close();
