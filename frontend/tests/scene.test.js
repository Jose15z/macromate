import { describe, expect, it } from "vitest";
import { createActor, enter, seeded, settle, STATES, step, ZONE } from "../src/game/scene/brain";
import { isNight, lightAt, skyAt } from "../src/game/scene/sky";
import { seasonFor } from "../src/game/season";

describe("creature brain", () => {
  it("only names states that exist", () => {
    for (const s of Object.values(STATES)) for (const next of Object.keys(s.next)) expect(STATES).toHaveProperty(next);
  });
  it("is repeatable for the same seed", () => {
    const [a, b] = [seeded(4), seeded(4)];
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it.each([false, true])("never leaves the walkable zone in an hour (night: %s)", (night) => {
    const actors = ["a", "b", "c", "d", "e"].map((id, i) => createActor(id, i, { night }));
    for (let i = 0; i < 36_000; i++)
      for (const a of actors) {
        step(a, 0.1, { night, others: actors });
        expect(a.x).toBeGreaterThanOrEqual(ZONE.x[0] - 1);
        expect(a.x).toBeLessThanOrEqual(ZONE.x[1] + 1);
        expect(a.y).toBeGreaterThanOrEqual(ZONE.y[0] - 1);
        expect(a.y).toBeLessThanOrEqual(ZONE.y[1] + 1);
      }
  });
  it("spends most of the night asleep and most of the day awake", () => {
    const share = (night) => {
      const a = createActor("mosslet", 0, { night });
      let asleep = 0;
      for (let i = 0; i < 20_000; i++) { step(a, 0.1, { night }); asleep += a.pose === "sleeping"; }
      return asleep / 20_000;
    };
    expect(share(true)).toBeGreaterThan(0.5);
    expect(share(false)).toBeLessThan(0.5);
  });
  it("a tap interrupts a walk and returns to normal", () => {
    const a = createActor("x", 1);
    enter(a, "walking");
    enter(a, "happy");
    expect(a.target).toBeNull();
    step(a, 5);
    expect(a.pose).not.toBe("happy");
  });
});

describe("walkable ground", () => {
  it("never sends a friend onto the companion or into the pot", () => {
    for (let x = ZONE.x[0]; x <= ZONE.x[1]; x += 4)
      for (let y = ZONE.y[0]; y <= ZONE.y[1]; y += 4) {
        const p = settle(x, y);
        expect(p.y < 500 && Math.abs(p.x - 500) < 140, `${x},${y}`).toBe(false);
        expect(p.x > 640 && p.y < 440, `${x},${y}`).toBe(false);
      }
  });
});

describe("sky and seasons", () => {
  it("has a valid colour at every minute and no jump at midnight", () => {
    for (let h = 0; h < 24; h += 1 / 60) {
      const s = skyAt(h);
      expect(s.top).toMatch(/^rgb\(\d+ \d+ \d+\)$/);
      expect(s.lamps).toBeGreaterThanOrEqual(0);
      expect(s.lamps).toBeLessThanOrEqual(1);
      expect(lightAt(h).y).toBeGreaterThan(0);
    }
    expect(skyAt(0)).toEqual(skyAt(24));
  });
  it("knows night from day", () => expect([2, 12, 22].map(isNight)).toEqual([true, false, true]));
  it("finds seasons, also across new year", () => {
    expect(seasonFor(new Date(2026, 11, 30)).id).toBe("newyear");
    expect(seasonFor(new Date(2027, 0, 3)).id).toBe("newyear");
    expect(seasonFor(new Date(2027, 6, 1))).toBeNull();
  });
});
