import { useState } from "react";
import { useT } from "../i18n";
import Icon from "./Icon";
import { MacroInline } from "./ui/Basics";

const MEAL_ICONS = { breakfast: "sun", lunch: "utensils", dinner: "moon", snack: "bookmark" };

function EntryRow({ entry, onUpdateGrams, onDelete, isNew }) {
  const { t } = useT();
  const [editing, setEditing] = useState(false);
  const [grams, setGrams] = useState(entry.grams);
  const [busy, setBusy] = useState(false);

  async function save() {
    const value = Number(grams);
    if (!value || value <= 0 || value === entry.grams) {
      setEditing(false);
      setGrams(entry.grams);
      return;
    }
    setBusy(true);
    try {
      await onUpdateGrams(entry, value);
      setEditing(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`entry${isNew ? " is-new" : ""}`}>
      {entry.image_url ? (
        <img src={entry.image_url} alt="" className="entry-thumb" loading="lazy" />
      ) : (
        <span className="entry-thumb placeholder" aria-hidden="true">
          <Icon name="utensils" size={16} />
        </span>
      )}
      <div className="entry-main">
        <span className="entry-name">{entry.name}</span>
        {editing ? (
          <span className="entry-edit">
            <span className="input-with-unit">
              <input
                type="number"
                min="1"
                inputMode="decimal"
                value={grams}
                autoFocus
                disabled={busy}
                aria-label={t("meal.editAmount")}
                onChange={(e) => setGrams(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") save();
                  if (e.key === "Escape") {
                    setEditing(false);
                    setGrams(entry.grams);
                  }
                }}
              />
              <span className="unit">g</span>
            </span>
            <button type="button" className="btn sm primary" onClick={save} disabled={busy}>
              {t("meal.save")}
            </button>
            <button
              type="button"
              className="btn sm ghost"
              onClick={() => {
                setEditing(false);
                setGrams(entry.grams);
              }}
              disabled={busy}
            >
              {t("common.cancel")}
            </button>
          </span>
        ) : (
          <span className="entry-sub">
            <span className="num">{entry.grams} g</span>
            {entry.brand && <span className="entry-brand"> · {entry.brand}</span>}
            <MacroInline protein={entry.protein} carbs={entry.carbs} fat={entry.fat} />
          </span>
        )}
      </div>
      <div className="entry-side">
        <span className="entry-kcal num">
          {Math.round(entry.kcal)}
          <span className="unit"> kcal</span>
        </span>
        {!editing && (
          <span className="entry-actions">
            <button type="button" className="icon-btn sm" aria-label={t("meal.editAmountOf", { name: entry.name })} title={t("meal.editAmount")} onClick={() => setEditing(true)}>
              <Icon name="pencil" size={15} />
            </button>
            <button type="button" className="icon-btn sm danger" aria-label={t("meal.removeItem", { name: entry.name })} title={t("meal.remove")} onClick={() => onDelete(entry)}>
              <Icon name="trash" size={15} />
            </button>
          </span>
        )}
      </div>
    </li>
  );
}

/* One meal of the diary: header with totals, entries, and add / copy actions. */
export default function MealSection({ meal, onAdd, onUpdateGrams, onDelete, onCopyYesterday, newIds }) {
  const { t } = useT();
  const [copying, setCopying] = useState(false);
  const count = meal.entries.length;

  async function copyYesterday() {
    setCopying(true);
    try {
      await onCopyYesterday(meal.meal_type);
    } finally {
      setCopying(false);
    }
  }

  return (
    <section className="card flush meal" aria-labelledby={`meal-${meal.meal_type}`}>
      <header className="meal-head">
        <span className="meal-icon" aria-hidden="true">
          <Icon name={MEAL_ICONS[meal.meal_type]} size={18} />
        </span>
        <div className="grow">
          <h3 id={`meal-${meal.meal_type}`}>{t(`meals.${meal.meal_type}`)}</h3>
          {count > 0 ? (
            <MacroInline protein={meal.totals.protein} carbs={meal.totals.carbs} fat={meal.totals.fat} />
          ) : (
            <span className="small muted">{t("meal.nothingYet")}</span>
          )}
        </div>
        {count > 0 && (
          <span className="meal-kcal num">
            {Math.round(meal.totals.kcal).toLocaleString()}
            <span className="unit"> kcal</span>
          </span>
        )}
        <button
          type="button"
          className="icon-btn outlined meal-add"
          onClick={() => onAdd(meal.meal_type)}
          aria-label={t("meal.addTo", { meal: t(`meals.${meal.meal_type}`) })}
          title={t("meal.addTo", { meal: t(`meals.${meal.meal_type}`) })}
        >
          <Icon name="plus" />
        </button>
      </header>

      {count > 0 && (
        <ul className="entries">
          {meal.entries.map((entry) => (
            <EntryRow
              key={entry.id}
              entry={entry}
              onUpdateGrams={onUpdateGrams}
              onDelete={onDelete}
              isNew={newIds?.has(entry.id)}
            />
          ))}
        </ul>
      )}

      <footer className="meal-foot">
        <button type="button" className="btn ghost sm" onClick={() => onAdd(meal.meal_type)}>
          <Icon name="plus" size={15} />
          {t("meal.addFood")}
        </button>
        {count === 0 && onCopyYesterday && (
          <button type="button" className="btn ghost sm" onClick={copyYesterday} disabled={copying}>
            <Icon name="copy" size={15} />
            {copying ? t("common.loading") : t("meal.copyYesterday")}
          </button>
        )}
      </footer>
    </section>
  );
}
