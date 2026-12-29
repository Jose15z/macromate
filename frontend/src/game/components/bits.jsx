import { useT } from "../../i18n";
import GameIcon from "../art/GameIcon";
import Ingredient from "../art/Ingredient";
import { useGame } from "../GameContext";

export function Coins({ n, size = 20 }) {
  const { t } = useT();
  return <span className="coins" role="img" aria-label={t("g.coins", { n })}><GameIcon name="acorn" size={size} /><b aria-hidden="true">{n}</b></span>;
}
export function Bar({ value, max, label, tone = "" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 100;
  return <div className={`gbar ${tone}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(1, Math.round(max))} aria-valuenow={Math.round(Math.min(value, max))}><span style={{ width: `${pct}%` }} /></div>;
}
export function LevelBar() {
  const { t } = useT();
  const { state } = useGame();
  const a = state.xp - state.level_floor, b = state.level_next - state.level_floor;
  return <Bar value={a} max={b} label={t("g.xpTo", { a, b })} />;
}
export function ItemList({ items, className = "" }) {
  const { by, tr } = useGame();
  return (
    <ul className={`item-list ${className}`}>
      {Object.entries(items).map(([id, n]) => (
        <li key={id}><Ingredient id={id} size={44} /><b>×{n}</b><span>{tr((by.ingredients[id] || by.items[id])?.name)}</span></li>
      ))}
    </ul>
  );
}
export function Hearts({ level, max = 5, label }) {
  return (
    <span className="hearts" role="img" aria-label={label}>
      {Array.from({ length: max }, (_, i) => <svg key={i} width="16" height="16" viewBox="-10 -11 20 19" className={i < level ? "on" : ""} aria-hidden="true"><path d="M0 7 C-11 -1 -9 -10 -4 -9 C-1 -9 0 -7 0 -6 C0 -7 1 -9 4 -9 C9 -10 11 -1 0 7Z" /></svg>)}
    </span>
  );
}
/** Page frame for game screens: loading, error and not-started handled once. */
export function GameGate({ children }) {
  const { t } = useT();
  const { ready, error, reload } = useGame();
  if (ready) return children;
  if (error) return <div className="card center stack"><p>{t("err.camp")}: {error}</p><div><button type="button" className="btn primary" onClick={reload}>{t("g.retry")}</button></div></div>;
  return <div className="camp-loading" role="status"><GameIcon name="camp" size={56} /><p>{t("g.loading")}</p></div>;
}
