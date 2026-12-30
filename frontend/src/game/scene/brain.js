/* What each camp creature is doing: a small, seedable state machine with no
   DOM in it, so it can be unit-tested with a fake clock. */

export const STATES = {
  idle: { next: { idle: 2, walking: 5, sitting: 2, playing: 1, gathering: 2 }, time: [2, 5] },
  walking: { next: { idle: 5, gathering: 3, sitting: 1 }, time: [0, 0] }, // ends on arrival
  sitting: { next: { idle: 4, sleeping: 1 }, time: [4, 9] },
  playing: { next: { idle: 1 }, time: [2, 4] },
  gathering: { next: { idle: 2, walking: 2 }, time: [2, 4] },
  sleeping: { next: { waking: 1 }, time: [14, 30] },
  waking: { next: { idle: 1 }, time: [1.4, 1.4] },
  happy: { next: { idle: 1 }, time: [1.6, 1.6] },
  eating: { next: { happy: 1 }, time: [2.6, 2.6] },
  waving: { next: { idle: 1 }, time: [1.8, 1.8] },
};

/* Walkable part of the board. The companion's mat and the pot sit inside it,
   so a destination there is moved to the nearest free side. */
export const ZONE = { x: [298, 696], y: [396, 646] };
export function settle(x, y) {
  if (y < 520 && Math.abs(x - 500) < 176) {
    if (y > 470) y = 520 + (y - 470);
    else x = x < 500 ? ZONE.x[0] + (x - 324) * 0.2 : ZONE.x[1] - (676 - x) * 0.2;
  }
  if (x > 604 && y < 462) y = 462 + (y - ZONE.y[0]) * 0.6;
  return { x: Math.min(ZONE.x[1], Math.max(ZONE.x[0], x)), y: Math.min(ZONE.y[1], Math.max(ZONE.y[0], y)) };
}
const START = [[300, 446], [676, 506], [420, 594], [560, 604], [664, 630]]; // spread out from the first frame
const SPEED = 34; // board units per second

export function seeded(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function createActor(id, index, { night = false } = {}) {
  const rand = seeded([...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7 + index));
  const [x, y] = START[index % START.length];
  const actor = { id, rand, x: x + rand() * 16, y: y + rand() * 14, facing: 1, pose: "idle", left: rand() * 3, target: null };
  if (night && rand() < 0.75) enter(actor, "sleeping");
  return actor;
}

export function enter(actor, pose) {
  const [lo, hi] = STATES[pose].time;
  actor.pose = pose;
  actor.left = lo + actor.rand() * (hi - lo);
  actor.target = null;
  if (pose === "walking") {
    actor.target = settle(ZONE.x[0] + actor.rand() * (ZONE.x[1] - ZONE.x[0]), ZONE.y[0] + actor.rand() * (ZONE.y[1] - ZONE.y[0]));
    actor.facing = actor.target.x >= actor.x ? 1 : -1;
  }
}

function choose(actor, night) {
  const options = { ...STATES[actor.pose].next };
  if (night && actor.pose !== "sleeping") {
    options.sleeping = (options.sleeping || 0) + 6;
    delete options.playing;
  }
  let roll = actor.rand() * Object.values(options).reduce((a, b) => a + b, 0);
  for (const [name, weight] of Object.entries(options)) if ((roll -= weight) <= 0) return name;
  return "idle";
}

/** Advance by dt seconds. Returns true when the pose changed. */
export function step(actor, dt, { night = false, others = [] } = {}) {
  if (actor.pose === "walking") {
    const dx = actor.target.x - actor.x, dy = actor.target.y - actor.y;
    const d = Math.hypot(dx, dy), move = SPEED * dt;
    if (d <= move) {
      actor.x = actor.target.x;
      actor.y = actor.target.y;
    } else {
      actor.x += (dx / d) * move;
      actor.y += (dy / d) * move * 0.8;
      return false;
    }
  } else if ((actor.left -= dt) > 0) return false;

  let pose = choose(actor, night);
  // don't settle on top of a friend: take a few more steps
  if (pose !== "walking" && actor.pose === "walking" && others.some((o) => o !== actor && Math.hypot(o.x - actor.x, (o.y - actor.y) * 2) < 60)) pose = "walking";
  enter(actor, pose);
  return true;
}
