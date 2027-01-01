import { describe, expect, it } from "vitest";
import { dealPairs, dropAt, isCaught, matchScore, nextOrder, shuffle } from "../src/game/minigames/logic";
import { describeError } from "../src/report";
import { dayStatus } from "../src/utils";

describe("minigame rules", () => {
  it("shuffles without losing or repeating anything", () => {
    const list = [1, 2, 3, 4, 5, 6];
    expect(shuffle(list).sort()).toEqual(list);
    expect(list).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it("deals exactly two of each kind", () => {
    const deck = dealPairs(["a", "b", "c"]);
    expect(deck).toHaveLength(6);
    for (const k of ["a", "b", "c"]) expect(deck.filter((c) => c.kind === k)).toHaveLength(2);
  });
  it("never scores a finished board below its pairs", () => {
    expect(matchScore(6, 6)).toBe(12);
    expect(matchScore(6, 500)).toBe(6);
  });
  it("catches only what is over the basket", () => {
    expect(isCaught({ x: 50, y: 80 }, 55)).toBe(true);
    expect(isCaught({ x: 50, y: 80 }, 80)).toBe(false);
    expect(isCaught({ x: 50, y: 20 }, 50)).toBe(false);
  });
  it("falls slower with reduced motion", () => expect(dropAt(0, 1, true)).toBeLessThan(dropAt(0, 1, false)));
  it("adds one step per round", () => expect(nextOrder(["a"], ["a", "b"], () => 0.9)).toEqual(["a", "b"]));
});

describe("day status", () => {
  it("does not confuse an empty day with a day of zero", () => {
    expect(dayStatus({ empty: true, kcal: 0 })).toBe("none");
    expect(dayStatus({ empty: false, meals: 1, kcal: 0 })).toBe("partial");
    expect(dayStatus({ empty: false, meals: 3 })).toBe("full");
  });
});

describe("error reports", () => {
  it("carry the type and our line, never the message", () => {
    const error = new TypeError("secret ana@example.com");
    error.stack = "TypeError: secret ana@example.com\n at x (https://app.example/assets/index-a1.js:3:14)";
    expect(describeError(error, "/diary")).toEqual({ kind: "TypeError", page: "/diary", at: "index-a1.js:3:14" });
  });
  it("survive something that is not an error", () => expect(describeError("oops", "/")).toEqual({ kind: "Error", page: "/", at: "" }));
});
