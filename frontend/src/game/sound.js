/* Sound, synthesised in the browser: no audio files, nothing to license.
   Everything is off until the player turns it on, and each group has its
   own switch. The AudioContext is only created after that choice. */

const KEY = "mm_sound";
const DEFAULTS = { on: false, music: true, ambience: true, effects: true, volume: 0.6 };
let ctx, master, loops = [], night = false;

export function readSound() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}
export function saveSound(changes) {
  const next = { ...readSound(), ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked */
  }
  refresh();
  return next;
}

function audio() {
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, { at = 0, length = 0.3, gain = 0.12, type = "sine", glide } = {}) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

const EFFECTS = {
  tap: () => tone(520, { length: 0.12, glide: 760, gain: 0.08 }),
  pet: () => { tone(640, { length: 0.16, glide: 920 }); tone(880, { at: 0.12, length: 0.2, glide: 1180 }); },
  gather: () => [0, 1, 2].forEach((i) => tone(420 + i * 110, { at: i * 0.07, length: 0.14, type: "triangle" })),
  coin: () => { tone(988, { length: 0.1, type: "triangle" }); tone(1319, { at: 0.09, length: 0.3, type: "triangle" }); },
  reveal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.12, length: 0.5, type: "triangle", gain: 0.1 })),
  cook: () => [330, 392, 494, 587].forEach((f, i) => tone(f, { at: i * 0.1, length: 0.35 })),
  miss: () => tone(300, { length: 0.18, glide: 220, gain: 0.07 }),
};
export function play(name) {
  const s = readSound();
  if (!s.on || !s.effects || !audio()) return;
  master.gain.value = s.volume;
  EFFECTS[name]?.();
}

function noiseLoop(cutoff, gain) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) data[i] = last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buffer;
  src.loop = true;
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start();
  return () => src.stop();
}

/* A slow music box: random steps on a pentatonic scale, quieter at night. */
function musicBox() {
  const scale = [262, 294, 330, 392, 440, 523, 587, 659];
  let i = 3;
  const id = setInterval(() => {
    if (document.hidden || Math.random() < 0.3) return;
    i = Math.max(0, Math.min(scale.length - 1, i + Math.floor(Math.random() * 5) - 2));
    tone(scale[i] * (night ? 0.5 : 1), { length: 1.8, gain: 0.035, type: "triangle" });
  }, night ? 1300 : 850);
  return () => clearInterval(id);
}
function stopLoops() {
  loops.forEach((stop) => stop());
  loops = [];
}
let inCamp = false;
function refresh() {
  stopLoops();
  const s = readSound();
  if (!inCamp || !s.on || !audio()) return;
  master.gain.value = s.volume;
  if (s.ambience) loops.push(noiseLoop(night ? 380 : 700, 0.5));
  if (s.music) loops.push(musicBox());
}
/** Start or stop the camp's background sound. */
export function setCampSound(active, isNight = false) {
  inCamp = active;
  night = isNight;
  refresh();
}
