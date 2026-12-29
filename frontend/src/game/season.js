/* Seasonal touches are data: dates, particles and a garland colour. They
   decorate the camp for everyone; nothing is locked behind them, nothing
   expires and nothing is sold. Add a row to add a season. */
export const SEASONS = [
  { id: "newyear", from: "12-28", to: "01-06", garland: ["#f8d25c", "#ef8fa8", "#8cc0dd"], particles: "petals" },
  { id: "blossom", from: "03-15", to: "04-20", garland: ["#fbd3dc", "#ffffff", "#b6d98a"], particles: "petals" },
  { id: "harvest", from: "09-15", to: "10-31", garland: ["#f4a45f", "#f8d25c", "#c26f62"], particles: "breeze" },
  { id: "lanterns", from: "12-01", to: "12-27", garland: ["#ffd97a", "#e2776b", "#7fbb63"], particles: "fireflies" },
];
export function seasonFor(date = new Date()) {
  const md = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return SEASONS.find((s) => (s.from <= s.to ? md >= s.from && md <= s.to : md >= s.from || md <= s.to)) || null;
}
