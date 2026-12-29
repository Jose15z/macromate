import { useT } from "../../i18n";
import InfoTip from "./InfoTip";

const fmt = (n) => Math.round(n).toLocaleString();

/* One macro: name, consumed / target, meter, and what is left. */
export default function MacroRow({ name, color, consumed, goal, unit = "g", info, showRemaining = true, bare = false }) {
  const { t } = useT();
  const pct = goal > 0 ? Math.min(100, (consumed / goal) * 100) : 0;
  const over = goal > 0 && consumed > goal;
  const remaining = goal - consumed;

  if (bare)
    return (
      <div className="row-between">
        <span className="macro-row-name"><span className="dot" style={{ color }} aria-hidden="true" />{name}</span>
        <strong className="num">{fmt(consumed)} {unit}</strong>
      </div>
    );

  return (
    <div className="macro-row">
      <div className="macro-row-head">
        <span className="macro-row-name">
          <span className="dot" style={{ color }} aria-hidden="true" />
          {name}
          {info && <InfoTip text={info} align="start" />}
        </span>
        <span className="macro-row-values">
          <strong>{fmt(consumed)}</strong> / {fmt(goal)} {unit}
        </span>
      </div>
      <div
        className="meter"
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={Math.round(goal)}
        aria-valuenow={Math.round(consumed)}
      >
        <div className={`meter-fill${over ? " over" : ""}`} style={{ width: `${pct}%`, background: over ? undefined : color }} />
      </div>
      {showRemaining && (
        <div className="macro-row-foot">
          {over
            ? t("macro.over", { n: fmt(-remaining), unit })
            : t("macro.left", { n: fmt(remaining), unit })}
        </div>
      )}
    </div>
  );
}
