import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import * as api from "../api";
import CalorieOverview from "../components/CalorieOverview";
import DateNav from "../components/DateNav";
import Icon from "../components/Icon";
import MealSection from "../components/MealSection";
import SuggestDialog from "../components/SuggestDialog";
import WaterCard from "../components/WaterCard";
import { ErrorBox, PageHeader } from "../components/ui/Basics";
import { useToast } from "../components/ui/Feedback";
import Modal from "../components/ui/Modal";
import ModalCancel from "../components/ui/ModalCancel";
import { useGame } from "../game/GameContext";
import * as gameApi from "../game/api";
import { useDay } from "../hooks";
import { useT } from "../i18n";
import { shiftDate, todayISO } from "../utils";

const MACROS = ["kcal", "protein", "carbs", "fat"];
const r1 = (n) => Math.round(n * 10) / 10;

/* Day payload with one entry taken out and the totals adjusted, so the UI
   updates before the server answers. */
function withoutEntry(day, entry) {
  const minus = (totals) => Object.fromEntries(MACROS.map((m) => [m, r1(totals[m] - entry[m])]));
  return {
    ...day,
    totals: minus(day.totals),
    meals: day.meals.map((m) =>
      m.meal_type === entry.meal_type
        ? { ...m, entries: m.entries.filter((e) => e.id !== entry.id), totals: minus(m.totals) }
        : m
    ),
  };
}

export default function Diary() {
  const { t } = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const date = searchParams.get("date") || todayISO();
  const { data: day, error, reload, setData } = useDay(date);
  const [suggesting, setSuggesting] = useState(false);
  const [recipeFrom, setRecipeFrom] = useState(null);
  // entries just added from the logging flow get a brief highlight (once)
  const [newIds] = useState(() => new Set(location.state?.newEntryIds || []));

  // deep links like /diary#meal-lunch scroll to that meal once loaded
  useEffect(() => {
    if (!day || !location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [day, location.hash]);

  // tells the camp the notebook was opened (once; it only matters for quests)
  const { ready, act } = useGame();
  const told = useRef(false);
  useEffect(() => {
    if (!ready || told.current) return;
    told.current = true;
    act("diary", () => gameApi.activity("view_diary"), { quiet: true });
  }, [ready, act]);

  async function handleDuplicate(entry) {
    try {
      await api.addEntry({ date: entry.date, meal_type: entry.meal_type, grams: entry.grams, food_id: entry.food_id });
      await reload({ silent: true });
      toast(t("entry.duplicated", { name: entry.name }));
    } catch (err) {
      toast.error(err.message);
    }
  }
  async function handleSaveFood(entry) {
    try {
      await api.updateFood(entry.food_id, { is_saved: true });
      toast(t("entry.savedFood", { name: entry.name }));
    } catch (err) {
      toast.error(err.message);
    }
  }

  function goTo(d) {
    setSearchParams(d === todayISO() ? {} : { date: d });
  }

  function handleAdd(meal) {
    navigate(`/add?date=${date}&meal=${meal}`);
  }

  async function handleUpdateGrams(entry, grams) {
    try {
      await api.updateEntry(entry.id, { grams });
      await reload({ silent: true });
      toast(t("toast.updated", { name: entry.name }));
    } catch (err) {
      toast.error(err.message);
    }
  }

  /* Removing a logged food is easy to reverse, so it happens at once and
     offers Undo instead of asking first (Apple: confirm only what can't be
     undone). The row leaves immediately and its neighbours close the gap. */
  async function handleDelete(entry) {
    setData((d) => (d ? withoutEntry(d, entry) : d));
    try {
      await api.deleteEntry(entry.id);
    } catch (err) {
      reload({ silent: true });
      toast.error(err.message);
      return;
    }
    reload({ silent: true });
    toast(t("toast.removed", { name: entry.name }), {
      duration: 6000,
      action: {
        label: t("toast.undo"),
        onClick: async () => {
          try {
            await api.addEntry({
              date: entry.date,
              meal_type: entry.meal_type,
              grams: entry.grams,
              food_id: entry.food_id,
            });
            await reload({ silent: true });
            toast(t("toast.restored", { name: entry.name }));
          } catch (err) {
            toast.error(err.message);
          }
        },
      },
    });
  }

  async function handleCopyYesterday(mealType) {
    try {
      const { copied } = await api.copyDay(shiftDate(date, -1), date, mealType);
      if (copied === 0) {
        toast(t("meal.nothingYesterday"), { kind: "info" });
        return;
      }
      await reload({ silent: true });
      toast(t("toast.copied", { n: copied }));
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <>
      <PageHeader
        title={t("diary.title")}
        subtitle={t("diary.subtitle")}
        actions={
          <button type="button" className="btn" onClick={() => setSuggesting(true)}>
            <Icon name="sparkles" size={16} />
            {t("dash.suggest")}
          </button>
        }
      />

      <DateNav date={date} onChange={goTo} />

      {error && <ErrorBox message={error} onRetry={() => reload()} retryLabel={t("common.retry")} />}

      <div className="grid">
        <div className="span-8 col-stack">
          {day
            ? day.meals.map((meal) => (
                <MealSection
                  key={meal.meal_type}
                  meal={meal}
                  onAdd={handleAdd}
                  onUpdateGrams={handleUpdateGrams}
                  onDelete={handleDelete}
                  onCopyYesterday={handleCopyYesterday}
                  onDuplicate={handleDuplicate}
                  onSave={handleSaveFood}
                  onSaveRecipe={setRecipeFrom}
                  newIds={newIds}
                />
              ))
            : [0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
        </div>

        <aside className="span-4 col-stack diary-aside">
          <section className="card" aria-labelledby="day-total">
            <div className="card-head">
              <h2 id="day-total">{t("diary.dayTotal")}</h2>
            </div>
            {day ? (
              <CalorieOverview totals={day.totals} goals={day.goals} ringSize={150} />
            ) : (
              <div className="skeleton" style={{ height: 320 }} />
            )}
          </section>
          <WaterCard date={date} compact />
        </aside>
      </div>

      {recipeFrom && <SaveRecipe meal={recipeFrom} onClose={() => setRecipeFrom(null)} />}
      {suggesting && <SuggestDialog date={date} onClose={() => setSuggesting(false)} />}
    </>
  );
}

/* Turn the foods of one meal into a reusable recipe. */
function SaveRecipe({ meal, onClose }) {
  const { t } = useT();
  const toast = useToast();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createRecipe(name.trim(), meal.entries.map((x) => ({ food_id: x.food_id, grams: x.grams })));
      toast(t("entry.recipeSaved"));
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }
  return (
    <Modal title={t("entry.recipe")} subtitle={meal.entries.map((x) => x.name).join(", ")} onClose={busy ? undefined : onClose}
      actions={<><ModalCancel>{t("common.cancel")}</ModalCancel><button type="submit" form="save-recipe" className="btn primary" disabled={busy || !name.trim()}>{t("meal.save")}</button></>}>
      <form id="save-recipe" className="form" onSubmit={save}><label>{t("entry.recipeName")}<input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} /></label></form>
    </Modal>
  );
}
