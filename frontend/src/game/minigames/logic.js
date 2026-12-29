/* Minigame rules without any DOM, so they can be tested. */
export const DURATION = 30;
export const dropAt = (y, dt, slow) => y + dt * (slow ? 20 : 34);
export const isCaught = (fruit, basketX) => fruit.y >= 74 && fruit.y <= 92 && Math.abs(fruit.x - basketX) < 13;

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const dealPairs = (kinds, random) => shuffle([...kinds, ...kinds], random).map((kind, id) => ({ id, kind }));
/** Fewer turns score higher, but never below the number of pairs found. */
export const matchScore = (pairs, turns) => Math.max(pairs, pairs * 3 - turns);
export const nextOrder = (order, kinds, random = Math.random) => [...order, kinds[Math.floor(random() * kinds.length)]];
