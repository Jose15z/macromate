import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import Icon from "../../components/Icon";
import MacroRow from "../../components/ui/MacroRow";
import ProgressRing from "../../components/ui/ProgressRing";
import { useT } from "../../i18n";

const fmt = (n) => Math.round(n).toLocaleString();

/* Today's numbers next to the camp: one line that opens into the macros.
   Respects "hide calories" and "hide targets". */
export default function CampFood({ day, open: always = false }) {
  const { t } = useT();
  const { profile } = useAuth();
  const [open, setOpen] = useState(always);
  const id = useId();
  const prefs = profile?.prefs || {};
  if (!day) return <div className="camp-food is-loading" aria-hidden="true" />;
  const { totals, goals } = day;
  const n = day.meals.reduce((a, m) => a + m.entries.length, 0);
  const left = goals.kcal - totals.kcal;
  const showTargets = !prefs.hide_targets;
  const line = prefs.hide_calories ? (n ? t("camp.meals", { n }) : t("camp.nothing"))
    : !showTargets ? (n ? t("camp.eaten", { n: fmt(totals.kcal) }) : t("camp.nothing"))
      : left >= 0 ? t("camp.left", { n: fmt(left) }) : t("camp.over", { n: fmt(-left) });

  return (
    <section className="camp-food" aria-label={t("camp.today")}>
      <button type="button" className="camp-food-line" onClick={() => !always && setOpen(!open)} aria-expanded={always ? undefined : open} aria-controls={always ? undefined : id} disabled={always}>
        {!prefs.hide_calories && showTargets && (
          <ProgressRing value={totals.kcal} max={goals.kcal} size={46} stroke={6} label={`${fmt(totals.kcal)} / ${fmt(goals.kcal)} kcal`} />
        )}
        <span className="grow"><b>{t("camp.today")}</b><span>{line}</span></span>
        {!always && <Icon name="chevronDown" size={20} className={open ? "flip" : ""} />}
      </button>
      {open && (
        <div id={id} className="camp-food-more">
          {[["protein", "--protein"], ["carbs", "--carbs"], ["fat", "--fat"]].map(([k, c]) => showTargets
            ? <MacroRow key={k} name={t(`dash.${k}`)} color={`var(${c})`} consumed={totals[k]} goal={goals[k]} showRemaining={false} />
            : <div key={k} className="row-between"><span><span className="dot" style={{ color: `var(${c})` }} /> {t(`dash.${k}`)}</span><b>{fmt(totals[k])} g</b></div>)}
          <div className="row camp-food-actions">
            <Link to="/diary" className="btn sm">{t("camp.openDiary")}</Link>
            <Link to="/add" className="btn sm primary">{t("camp.log")}</Link>
          </div>
        </div>
      )}
    </section>
  );
}
