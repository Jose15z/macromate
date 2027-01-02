import { useState } from "react";
import { useT } from "../i18n";
import { MEAL_TYPES } from "../utils";
import Icon from "./Icon";
import PortionChips from "./PortionChips";
import { Segmented } from "./ui/Basics";
import Modal from "./ui/Modal";

const round1 = (n) => Math.round(n * 10) / 10;

/* Choose how much and which meal, see the nutrition update live, add.
   Used for library foods, OpenFoodFacts results and scanned products. */
export function PortionPanel({ food, meal, onMealChange, grams, onGramsChange, remainingKcal }) {
  const { t } = useT();
  const serving = food.serving_size_g > 0 ? food.serving_size_g : null;
  const [unit, setUnit] = useState(serving ? "serving" : "g");
  const [servings, setServings] = useState(1);

  const g = Number(grams) || 0;
  const scale = g / 100;
  const kcal = food.kcal_100g * scale;

  function setFromServings(v) {
    setServings(v);
    const n = Number(v);
    onGramsChange(n > 0 ? Math.round(n * serving) : "");
  }

  function step(dir) {
    if (unit === "serving") {
      const next = Math.max(0.5, round1((Number(servings) || 0) + dir * 0.5));
      setFromServings(next);
    } else {
      const inc = g >= 100 ? 25 : 10;
      onGramsChange(Math.max(inc, Math.round(g + dir * inc)));
    }
  }

  return (
    <div className="portion">
      <div className="field">
        <span className="row-between">
          <span>{t("portion.howMuch")}</span>
          {serving && (
            <Segmented
              label={t("portion.unit")}
              value={unit}
              onChange={(u) => {
                setUnit(u);
                if (u === "serving") setFromServings(round1(g / serving) || 1);
              }}
              options={[
                { value: "serving", label: t("portion.servings") },
                { value: "g", label: t("portion.grams") },
              ]}
            />
          )}
        </span>
        <div className="stepper">
          <button type="button" className="icon-btn outlined" onClick={() => step(-1)} aria-label={t("portion.less")}>
            <Icon name="minus" />
          </button>
          <span className="input-with-unit grow">
            {unit === "serving" ? (
              <input
                type="number"
                inputMode="decimal"
                min="0.1"
                step="0.5"
                value={servings}
                onChange={(e) => setFromServings(e.target.value)}
                aria-label={t("portion.servings")}
              />
            ) : (
              <input
                type="number"
                inputMode="decimal"
                min="1"
                value={grams}
                onChange={(e) => onGramsChange(e.target.value)}
                aria-label={t("portion.grams")}
              />
            )}
            <span className="unit">{unit === "serving" ? t("portion.srv") : "g"}</span>
          </span>
          <button type="button" className="icon-btn outlined" onClick={() => step(1)} aria-label={t("portion.more")}>
            <Icon name="plus" />
          </button>
        </div>
        <PortionChips portions={food.portions} grams={grams} onPick={(n) => { setUnit("g"); onGramsChange(n); }} />
        <span className="field-hint num">
          {unit === "serving"
            ? t("portion.servingIs", { g: Math.round(serving), total: g })
            : serving
              ? t("portion.servingSize", { g: Math.round(serving) })
              : t("portion.per100")}
        </span>
      </div>

      <div className="portion-kcal kcal-info">
        <span className="portion-kcal-value num">{food.kcal_100g == null ? "—" : Math.round(kcal).toLocaleString()}</span>
        <span className="muted">kcal</span>
        {food.kcal_100g != null && remainingKcal != null && remainingKcal > 0 && (
          <span className="badge num">{t("portion.ofRemaining", { n: Math.round((kcal / remainingKcal) * 100) })}</span>
        )}
      </div>
      <div className="nutri-grid three">
        {[
          ["protein", food.protein_100g],
          ["carbs", food.carbs_100g],
          ["fat", food.fat_100g],
        ].map(([k, v]) => (
          <div key={k} className="nutri-cell">
            <span className="nutri-name">
              <span className={`dot c-${k}`} aria-hidden="true" />
              {t(`dash.${k}`)}
            </span>
            <strong className="num">{v == null ? "—" : `${round1(v * scale)} g`}</strong>
          </div>
        ))}
      </div>

      {food.is_recipe && <p className="note small">{t("local.note")}</p>}

      <div className="field">
        <span>{t("portion.meal")}</span>
        <Segmented
          block
          label={t("portion.meal")}
          value={meal}
          onChange={onMealChange}
          options={MEAL_TYPES.map((m) => ({ value: m, label: t(`meals.${m}`) }))}
        />
      </div>
    </div>
  );
}

export default function PortionSheet({ food, initialMeal, remainingKcal, onAdd, onClose }) {
  const { t } = useT();
  const [meal, setMeal] = useState(initialMeal);
  const [grams, setGrams] = useState(Math.round(food.serving_size_g || 100));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add() {
    const g = Number(grams);
    if (!g || g <= 0) {
      setError(t("portion.invalid"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onAdd(g, meal);
    } catch (err) {
      setError(err.message || t("portion.addError"));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={food.name}
      subtitle={food.brand || undefined}
      onClose={busy ? undefined : onClose}
      actions={
        <button type="button" className="btn primary lg block" onClick={add} disabled={busy}>
          {busy ? t("qty.adding") : t("portion.addTo", { meal: t(`meals.${meal}`) })}
        </button>
      }
    >
      <PortionPanel
        food={food}
        meal={meal}
        onMealChange={setMeal}
        grams={grams}
        onGramsChange={setGrams}
        remainingKcal={remainingKcal}
      />
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
