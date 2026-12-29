/* The camp's clock. Test builds may pin it with ?hour=22&weather=rain so
   every time of day can be looked at without waiting for it. */
const TOOLS = import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === "1";
const param = (name) => (TOOLS ? new URLSearchParams(window.location.search).get(name) : null);

export function currentHour() {
  const forced = param("hour");
  if (forced !== null && forced !== "" && Number(forced) >= 0 && Number(forced) < 24) return Number(forced);
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
}
export const weatherOverride = () => param("weather");
