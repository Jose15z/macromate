import { getLang, translate } from "./i18n";

export function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function shiftDate(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function formatDate(dateStr) {
  if (dateStr === todayISO()) return translate("date.today");
  if (dateStr === shiftDate(todayISO(), -1)) return translate("date.yesterday");
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString(
    getLang() === "es" ? "es" : undefined,
    { weekday: "short", month: "short", day: "numeric" }
  );
}

export function shortDate(dateStr) {
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString(
    getLang() === "es" ? "es" : undefined,
    { month: "short", day: "numeric" }
  );
}

export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];

/** The meal someone is most likely logging right now. */
export function guessMealByHour(h = new Date().getHours()) {
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 18) return "snack";
  return "dinner";
}

/** Read the target date + meal from the URL, with safe defaults. */
export function logTarget(searchParams) {
  const date = searchParams.get("date") || todayISO();
  const meal = MEAL_TYPES.includes(searchParams.get("meal"))
    ? searchParams.get("meal")
    : guessMealByHour();
  return { date, meal };
}

/* What we can honestly say about a day: nothing recorded, one meal only, or
   a fuller record. */
export const dayStatus = (d) => (d.empty ? "none" : d.meals <= 1 ? "partial" : "full");
