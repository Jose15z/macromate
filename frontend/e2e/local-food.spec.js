import AxeBuilder from "@axe-core/playwright";
import { API, expect, overflow, test, watch } from "./helpers";

test("Colombian dish: found in Spanish, added by the bowl, labelled as a typical recipe", async ({ page, account, request }) => {
  await page.addInitScript(() => localStorage.setItem("mm_lang", "es"));
  await page.route("**/api/search-products**", (r) => r.fulfill({ json: { products: [] } }));
  await page.setViewportSize({ width: 320, height: 640 });
  const errors = watch(page);
  await page.goto("/add?meal=lunch");
  await page.getByRole("searchbox").fill("frijoles");
  const row = page.getByRole("button", { name: /Fríjoles antioqueños/ });
  await expect(row).toContainText("Receta típica");
  await row.click();
  await page.getByRole("button", { name: "1 taza · unos 250 g" }).click();
  await expect(page.getByText("Calculado con una receta típica")).toBeVisible();
  expect(await overflow(page)).toBe(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: /Añadir a/ }).last().click();
  await expect(page).toHaveURL(/\/diary/);
  const day = await (await request.get(`${API}/api/diary/${account.today()}`, { headers: account.headers })).json();
  const [entry] = day.meals.flatMap((m) => m.entries);
  expect(entry).toMatchObject({ name: "Fríjoles antioqueños", grams: 250 });
  expect(errors).toEqual([]);
});

test("photo: household portions change the grams", async ({ page, account }) => {
  expect(account.email).toBeTruthy();
  await page.route("**/api/recognize", (r) => r.fulfill({ json: { foods: [{ name: "Ajiaco", confidence: 0.9, estimated_grams: 420, grams_low: 300, grams_high: 550, kcal_100g: 68, protein_100g: 4.6, carbs_100g: 10, fat_100g: 1.3, fiber_100g: 1, source: "recipe", source_name: "Ajiaco santafereño", source_id: null, portions: [{ unit: "bowl", grams: 500 }, { unit: "small_bowl", grams: 300 }] }] } }));
  await page.goto("/photo");
  await page.getByTestId("library").setInputFiles({ name: "p.gif", mimeType: "image/gif", buffer: Buffer.from("R0lGODlhAQABAAAAACw=", "base64") });
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect(page.getByText("Estimated from a typical recipe: Ajiaco santafereño")).toBeVisible();
  await page.getByRole("button", { name: "1 small bowl · about 300 g" }).click();
  await expect(page.locator(".detected-amount input")).toHaveValue("300");
});
