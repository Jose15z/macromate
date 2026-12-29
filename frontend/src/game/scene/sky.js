/* Time of day as a continuous blend, not six hard-switched pictures.
   Each stop: hour, sky top, sky bottom, shade laid over the land, and how
   lit the lamps are. */
const STOPS = [
  [0, "#1c2452", "#4a5590", "#26306b", 0.52, 1],
  [4.5, "#28305f", "#6a6ba3", "#2f3873", 0.46, 1],
  [6, "#8fa5d8", "#ffc9b0", "#c88a9a", 0.2, 0.5],
  [7.5, "#a5d3f0", "#ffe6bd", "#ffd9a0", 0.08, 0],
  [10, "#8fd0f3", "#dcf3fa", "#ffffff", 0, 0],
  [15, "#8ccbf0", "#eaf5f3", "#fff0c8", 0.03, 0],
  [17, "#96c4e6", "#ffe0ad", "#ffc074", 0.13, 0.1],
  [18.5, "#8279b8", "#ff9f7c", "#d5706c", 0.24, 0.8],
  [20, "#343c78", "#8d74ab", "#3a3f7d", 0.42, 1],
  [24, "#1c2452", "#4a5590", "#26306b", 0.52, 1],
];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a + (b - a) * t;
const mixHex = (a, b, t) => `rgb(${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], t))).join(" ")})`;

export function skyAt(hour) {
  const i = Math.max(1, STOPS.findIndex((s) => s[0] >= hour));
  const [a, b] = [STOPS[i - 1], STOPS[i]];
  const t = (hour - a[0]) / (b[0] - a[0] || 1);
  return { top: mixHex(a[1], b[1], t), bottom: mixHex(a[2], b[2], t), shade: mixHex(a[3], b[3], t), shadeAlpha: mix(a[4], b[4], t), lamps: mix(a[5], b[5], t) };
}

export function phaseAt(hour) {
  if (hour < 5) return "latenight";
  if (hour < 7) return "dawn";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 19.5) return "sunset";
  return "night";
}
export const isNight = (hour) => hour < 5.5 || hour >= 20;

/** Sun or moon along an arc, in scene units. */
export function lightAt(hour) {
  const night = hour < 6 || hour >= 18.5;
  const t = night ? (((hour - 18.5 + 24) % 24) / 11.5) : (hour - 6) / 12.5;
  return { night, x: 300 + 400 * t, y: 190 - Math.sin(Math.PI * t) * 110 };
}
