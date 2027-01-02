import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Creature from "../src/game/art/Creature";
import Decoration from "../src/game/art/Decoration";
import Dish from "../src/game/art/Dish";
import Ingredient from "../src/game/art/Ingredient";
import { ORIGINAL_PACK } from "../src/game/art/registry";
import { SCENES } from "../src/game/scene/Habitats";
import { APP_STRINGS } from "../src/i18n.app";
import { FOOD_STRINGS } from "../src/i18n.food";
import { LOCAL_STRINGS } from "../src/i18n.local";
import { OPS_STRINGS } from "../src/i18n.ops";
import { GAME_STRINGS } from "../src/game/strings";

const root = path.resolve(import.meta.dirname, "../../backend/game/content");
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));
const creatures = fs.readdirSync(path.join(root, "creatures")).map((f) => read(`creatures/${f}`));

// the backend owns the content and the frontend owns the drawings
describe("every content id has its own drawing", () => {
  const drawn = (Art, id) => {
    const html = renderToStaticMarkup(<Art id={id} />);
    expect(html, id).not.toBe(renderToStaticMarkup(<Art id="no-such-id" />));
    expect(html.length, id).toBeGreaterThan(200);
  };
  it("creatures", () => {
    expect(creatures.length).toBeGreaterThan(10);
    for (const c of creatures) {
      expect(ORIGINAL_PACK, c.id).toHaveProperty(c.id);
      for (const aurora of [false, true]) expect(renderToStaticMarkup(<Creature form={c.id} aurora={aurora} />)).toContain("<path");
    }
  });
  it("ingredients", () => read("ingredients.json").forEach((x) => drawn(Ingredient, x.id)));
  it("recipes", () => read("recipes.json").forEach((x) => drawn(Dish, x.id)));
  it("decorations", () => read("shop.json").decorations.forEach((x) => drawn(Decoration, x.id)));
  it("habitats", () => read("habitats.json").forEach((x) => expect(SCENES).toHaveProperty(x.id)));
});

describe("strings", () => {
  for (const [name, dict] of Object.entries({ APP_STRINGS, FOOD_STRINGS, GAME_STRINGS, OPS_STRINGS, LOCAL_STRINGS }))
    it(`${name} has the same keys and placeholders in both languages`, () => {
      expect(Object.keys(dict.es).sort()).toEqual(Object.keys(dict.en).sort());
      const holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
      for (const k of Object.keys(dict.en)) expect(holes(dict.es[k]), k).toBe(holes(dict.en[k]));
    });
  it("every household measure has a name", () => {
    const { foods } = JSON.parse(fs.readFileSync(path.join(root, "../../data/colombia.json"), "utf8"));
    for (const f of foods) for (const unit of Object.keys(f.portions)) expect(LOCAL_STRINGS.es, f.id).toHaveProperty([`unit.${unit}`]);
  });
  it("content is written in both languages", () => {
    const walk = (v, at) => {
      if (!v || typeof v !== "object") return;
      if ("en" in v || "es" in v) { expect(v.en, at).toBeTruthy(); expect(v.es, at).toBeTruthy(); return; }
      for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
    };
    for (const f of fs.readdirSync(root).filter((x) => x.endsWith(".json"))) walk(read(f), f);
    creatures.forEach((c) => walk(c, c.id));
  });
});
