import { usePrefs } from "../AuthContext";
import { useT } from "../i18n";
import InfoTip from "./ui/InfoTip";
import MacroRow from "./ui/MacroRow";
import ProgressRing from "./ui/ProgressRing";

const fmt = (n) => Math.round(n).toLocaleString();

/* The day at a glance: remaining calories in a ring, the
   goal − eaten = left equation, and the three macros. */
export default function CalorieOverview({ totals, goals, showMacros = true, ringSize = 196 }) {
  const { t } = useT();
  const prefs = usePrefs();
  const left = goals.kcal - totals.kcal;
  const over = left < 0;
  const pct = goals.kcal > 0 ? Math.round((totals.kcal / goals.kcal) * 100) : 0;

  // without targets or calories the day is a plain record, not a budget
  if (prefs.hide_targets || prefs.hide_calories)
    return (
      <div className="overview-plain">
        {!prefs.hide_calories && <p><span className="overview-big num">{fmt(totals.kcal)}</span> <span className="muted">kcal {t("overview.logged")}</span></p>}
        {showMacros && ["protein", "carbs", "fat"].map((k) => prefs.hide_targets
          ? <div key={k} className="row-between"><span><span className={`dot c-${k}`} aria-hidden="true" /> {t(`dash.${k}`)}</span><strong className="num">{fmt(totals[k])} g</strong></div>
          : <MacroRow key={k} name={t(`dash.${k}`)} color={`var(--${k})`} consumed={totals[k]} goal={goals[k]} />)}
      </div>
    );

  return (
    <div className="overview">
      <div className="overview-ring">
        <ProgressRing
          value={totals.kcal}
          max={goals.kcal}
          size={ringSize}
          stroke={ringSize > 160 ? 16 : 12}
          label={t("ring.aria", { consumed: fmt(totals.kcal), goal: fmt(goals.kcal) })}
        >
          <span className={`overview-big num${over ? " is-over" : ""}`}>{fmt(Math.abs(left))}</span>
          <span className="overview-big-label">{over ? t("overview.kcalOver") : t("overview.kcalLeft")}</span>
          <span className="overview-pct num">{t("overview.pctOfGoal", { n: pct })}</span>
        </ProgressRing>
      </div>

      <div className="overview-body">
        <div className="equation" aria-label={t("overview.equationAria")}>
          <div className="eq-item">
            <span className="eq-label">
              {t("overview.goal")}
              <InfoTip text={t("help.calorieGoal")} align="start" />
            </span>
            <span className="eq-value num">{fmt(goals.kcal)}</span>
          </div>
          <span className="eq-op" aria-hidden="true">−</span>
          <div className="eq-item">
            <span className="eq-label">{t("overview.eaten")}</span>
            <span className="eq-value num">{fmt(totals.kcal)}</span>
          </div>
          <span className="eq-op" aria-hidden="true">=</span>
          <div className="eq-item">
            <span className="eq-label">{over ? t("overview.over") : t("overview.left")}</span>
            <span className={`eq-value num ${over ? "is-over" : "c-accent"}`}>{fmt(Math.abs(left))}</span>
          </div>
        </div>

        {showMacros && (
          <div className="overview-macros">
            <MacroRow name={t("dash.protein")} color="var(--protein)" consumed={totals.protein} goal={goals.protein} info={t("help.protein")} />
            <MacroRow name={t("dash.carbs")} color="var(--carbs)" consumed={totals.carbs} goal={goals.carbs} info={t("help.carbs")} />
            <MacroRow name={t("dash.fat")} color="var(--fat)" consumed={totals.fat} goal={goals.fat} info={t("help.fat")} />
          </div>
        )}
      </div>
    </div>
  );
}
