import { expect, test } from "./helpers";

const product = (fields) => ({ barcode: "7700000000017", name: "Oat bar", brand: "Test", image: "", serving_size_g: 40, serving_size: "40 g", kcal_100g: 400, protein_100g: 8, carbs_100g: 60, fat_100g: 12, fiber_100g: null, sugar_100g: null, sodium_100g: null, missing: [], warnings: [], ...fields });

test.beforeEach(({ account }) => account.prefs({ game: false }));

test("asks for a value the label does not have instead of logging zero", async ({ page, account, request }) => {
  await page.route("**/api/product/**", (r) => r.fulfill({ json: product({ protein_100g: null, missing: ["protein"] }) }));
  await page.goto("/product/7700000000017");
  const add = page.getByRole("button", { name: /^Add to/ });
  await expect(page.getByText("No data").first()).toBeVisible();
  await expect(add).toBeDisabled();
  await page.getByLabel(/Protein per 100 g/).fill("9");
  await add.click();
  await expect(page).toHaveURL(/\/diary/);
  const day = await (await request.get(`http://localhost:8010/api/diary/${account.today()}`, { headers: account.headers })).json();
  const entry = day.meals.flatMap((m) => m.entries)[0];
  expect(entry.protein).toBeCloseTo(3.6, 1);
  expect(entry.source).toBe("manual");
});

test("photo: shows the range and source, survives a failed save without duplicates", async ({ page, account, request }) => {
  const food = (name, extra) => ({ name, confidence: 0.9, estimated_grams: 100, grams_low: 80, grams_high: 130, kcal_100g: 130, protein_100g: 2.7, carbs_100g: 28, fat_100g: 0.3, fiber_100g: 0.4, source: "usda", source_name: "Rice, white, cooked", source_id: 1, reference_name: "rice", ...extra });
  await page.route("**/api/recognize", (r) => r.fulfill({ json: { foods: [food("Rice"), food("Stew", { source: "ai_estimate", confidence: 0.3 })] } }));
  await page.goto("/photo");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  await page.getByTestId("library").setInputFiles({ name: "p.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect(page.getByText("Likely between 80 and 130 g").first()).toBeVisible();
  await expect(page.getByText("Values from USDA: Rice, white, cooked")).toBeVisible();
  await expect(page.getByText("Please check")).toBeVisible();

  let calls = 0;
  await page.route("**/api/diary/entries", (r) => (++calls === 2 ? r.fulfill({ status: 500, json: { detail: "Try again" } }) : r.continue()));
  const save = page.getByRole("button", { name: /Add 2 item/ });
  await save.click();
  await expect(page.getByRole("alert")).toBeVisible();
  await save.click();
  await expect(page).toHaveURL(/\/diary/);
  const day = await (await request.get(`http://localhost:8010/api/diary/${account.today()}`, { headers: account.headers })).json();
  expect(day.meals.flatMap((m) => m.entries).map((e) => e.name).sort()).toEqual(["Rice", "Stew"]);
});

test("photo: a failure offers writing it by hand", async ({ page, account }) => {
  expect(account.email).toBeTruthy();
  await page.route("**/api/recognize", (r) => r.fulfill({ status: 503, json: { detail: "Photo recognition is not available" } }));
  await page.goto("/photo");
  await page.getByTestId("library").setInputFiles({ name: "p.gif", mimeType: "image/gif", buffer: Buffer.from("R0lGODlhAQABAAAAACw=", "base64") });
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect(page.getByRole("alert")).toContainText("not available");
  await page.getByRole("button", { name: "Enter it by hand" }).click();
  await expect(page).toHaveURL(/\/manual/);
});

test("diary: duplicate, change, save as recipe and delete", async ({ page, account }) => {
  await account.log("Lentils");
  await page.goto("/diary");
  const menu = page.getByRole("button", { name: "Actions for Lentils" });
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(menu).toHaveCount(2);
  await page.getByRole("button", { name: "Save as recipe" }).click();
  await page.getByLabel("Recipe name").fill("Lentil day");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await menu.first().click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(menu).toHaveCount(1);
  await page.goto("/recipes");
  await expect(page.getByText("Lentil day")).toBeVisible();
});

test("report: empty days say no data and photo estimates are marked", async ({ page, account }) => {
  await account.log("Soup", { source: "ai" });
  await page.goto("/trends");
  await expect(page.getByText("No data", { exact: true })).toHaveCount(6);
  await expect(page.getByText("Maybe incomplete")).toHaveCount(1);
  await expect(page.getByText("Includes photo estimates")).toHaveCount(1);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download JSON" }).click()]);
  expect(file.suggestedFilename()).toBe("macro-garden-diary.json");
});

test("calories and targets can be hidden", async ({ page, account }) => {
  await account.log("Rice");
  await account.prefs({ game: false, hide_calories: true, hide_targets: true });
  for (const path of ["/", "/diary", "/nutrition", "/trends"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    const text = await page.locator("main").innerText();
    expect(text, path).not.toMatch(/\d\s*kcal/i);
  }
});

test("without the camp, the app opens on plain nutrition", async ({ page, account }) => {
  expect(account.email).toBeTruthy();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Camp", exact: true })).toHaveCount(0);
  await expect(page.locator(".scene")).toHaveCount(0);
});
