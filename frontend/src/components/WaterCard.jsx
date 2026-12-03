import { useState } from "react";
import * as api from "../api";
import { useAuth } from "../AuthContext";
import { useWater } from "../hooks";
import { useT } from "../i18n";
import Icon from "./Icon";
import { useToast } from "./ui/Feedback";
import InfoTip from "./ui/InfoTip";

const GLASS = 250;

/* Hydration for one day: a meter, glass markers and one-tap adds.
   Updates optimistically and rolls back on failure. */
export default function WaterCard({ date, compact = false, onChange }) {
  const { t } = useT();
  const { profile } = useAuth();
  const toast = useToast();
  const { data, error, reload, setData } = useWater(date);
  const [saving, setSaving] = useState(false);

  const goal = data?.goal_ml || profile?.water_goal_ml || 2000;
  const ml = data?.ml ?? 0;
  const pct = Math.min(100, (ml / goal) * 100);
  const glasses = Math.max(1, Math.round(goal / GLASS));
  const filled = Math.floor(ml / GLASS);

  async function change(delta) {
    const next = Math.max(0, Math.min(10000, ml + delta));
    if (next === ml) return;
    const prev = data;
    setData({ ...(data || {}), ml: next, goal_ml: goal });
    onChange?.(next);
    setSaving(true);
    try {
      await api.setWater(date, next);
    } catch (err) {
      setData(prev);
      onChange?.(prev?.ml ?? 0);
      toast.error(err.message || t("water.saveError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card water-card" aria-labelledby={`water-${date}`}>
      <div className="card-head">
        <h2 id={`water-${date}`}>
          <Icon name="droplet" size={18} className="c-water" />
          {t("water.title")}
          <InfoTip text={t("help.water")} />
        </h2>
        <span className="muted small num">
          <strong className="c-water">{ml.toLocaleString()}</strong> / {goal.toLocaleString()} ml
        </span>
      </div>

      {error ? (
        <div className="row small">
          <span className="error">{error}</span>
          <button type="button" className="btn sm" onClick={() => reload()}>
            {t("common.retry")}
          </button>
        </div>
      ) : (
        <>
          {glasses <= 16 ? (
            <>
              <div className="glasses" role="progressbar" aria-label={t("water.title")} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={ml}>
                {Array.from({ length: glasses }, (_, i) => (
                  <span key={i} className={`glass${i < filled ? " full" : ""}`} />
                ))}
              </div>
              {!compact && <p className="water-sub num">{t("water.glasses", { n: filled, total: glasses })}</p>}
            </>
          ) : (
            <div className="meter thick" role="progressbar" aria-label={t("water.title")} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={ml}>
              <div className="meter-fill" style={{ width: `${pct}%`, background: "var(--water)" }} />
            </div>
          )}
          <div className="water-actions">
            <button
              type="button"
              className="icon-btn outlined"
              onClick={() => change(-GLASS)}
              disabled={saving || ml === 0}
              aria-label={t("water.remove", { n: GLASS })}
            >
              <Icon name="minus" />
            </button>
            <button type="button" className="btn grow" onClick={() => change(GLASS)} disabled={saving}>
              <Icon name="plus" size={16} />
              {t("water.glass", { n: GLASS })}
            </button>
            <button type="button" className="btn grow" onClick={() => change(500)} disabled={saving}>
              <Icon name="plus" size={16} />
              500 ml
            </button>
          </div>
          {ml >= goal && <p className="small c-water strong">{t("water.done")}</p>}
        </>
      )}
    </section>
  );
}
