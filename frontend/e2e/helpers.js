import { expect, test as base } from "@playwright/test";

export const API = "http://localhost:8010";
let n = 0;

/* Every test gets its own account on the throwaway database. */
export const test = base.extend({
  account: async ({ request, page }, provide) => {
    const email = `e2e-${Date.now()}-${process.pid}-${n++}@example.com`;
    const res = await request.post(`${API}/api/auth/register`, { data: { email, password: "e2e-only-password", display_name: "Ana" } });
    expect(res.ok()).toBeTruthy();
    const { token } = await res.json();
    const headers = { Authorization: `Bearer ${token}` };
    await page.addInitScript((t) => {
      if (!localStorage.getItem("mm_token")) localStorage.setItem("mm_token", t);
      if (!localStorage.getItem("mm_lang")) localStorage.setItem("mm_lang", "en");
    }, token);
    await provide({
      email,
      headers,
      today: () => new Date().toLocaleDateString("sv-SE"),
      async start() {
        const res = await request.post(`${API}/api/game/start?tz=0`, { headers, data: { starter: "mosslet", nickname: "Pip" } });
        expect(res.ok(), await res.text()).toBeTruthy();
      },
      prefs: (prefs) => request.put(`${API}/api/me`, { headers, data: { prefs } }),
      async log(name, extra = {}) {
        const res = await request.post(`${API}/api/diary/entries`, { headers, data: { date: this.today(), meal_type: "lunch", grams: 200, food: { name, kcal_100g: 150, protein_100g: 10, carbs_100g: 20, fat_100g: 3, ...extra } } });
        expect(res.ok(), await res.text()).toBeTruthy();
        return res.json();
      },
    });
  },
});
export { expect };

/* A page is healthy when nothing threw and nothing spills sideways. */
export function watch(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}
export const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
