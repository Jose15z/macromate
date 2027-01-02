import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import * as api from "../api";
import Icon from "../components/Icon";
import Loading from "../components/Loading";
import PortionSheet from "../components/PortionSheet";
import { EmptyState, ErrorBox, MacroInline, PageHeader, Segmented } from "../components/ui/Basics";
import { useConfirm, useToast } from "../components/ui/Feedback";
import Modal from "../components/ui/Modal";
import { guessMealByHour, useDay } from "../hooks";
import { useT } from "../i18n";
import { formatDate, MEAL_TYPES, todayISO } from "../utils";

const TABS = ["recent", "frequent", "saved", "scanned", "recipes"];

function FoodRow({ food, onSelect, onDelete, deleteLabel }) {
  const { t } = useT();
  return (
    <li className="food-row">
      <button type="button" className="list-item" onClick={() => onSelect(food)}>
        {food.image_url ? (
          <img src={food.image_url} alt="" className="food-thumb" loading="lazy" />
        ) : (
          <span className="food-thumb placeholder" aria-hidden="true">
            <Icon name="utensils" size={16} />
          </span>
        )}
        <span className="list-item-main">
          <span className="list-item-title">{food.name}</span>
          <span className="list-item-sub">
            {food.brand ? `${food.brand} · ` : ""}
            {food.is_recipe ? `${t("local.hint")} · ` : ""}
            <MacroInline protein={food.protein_100g} carbs={food.carbs_100g} fat={food.fat_100g} />
          </span>
        </span>
        <span className="list-item-side kcal-info">
          <strong>{food.kcal_100g == null ? "—" : Math.round(food.kcal_100g)}</strong>
          <span className="xs muted">kcal/100 g</span>
        </span>
        <span className="food-row-add" aria-hidden="true">
          <Icon name="plus" size={18} />
        </span>
      </button>
      {onDelete && (
        <button type="button" className="icon-btn sm danger food-row-delete" onClick={() => onDelete(food)} aria-label={deleteLabel}>
          <Icon name="trash" size={15} />
        </button>
      )}
    </li>
  );
}

function RecipeLogDialog({ recipe, meal, onConfirm, onCancel }) {
  const { t } = useT();
  const [factor, setFactor] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const f = Number(factor) || 0;

  async function confirm() {
    if (f <= 0) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm(recipe, f);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={recipe.name}
      subtitle={t("recipes.items", { n: recipe.items.length })}
      onClose={busy ? undefined : onCancel}
      actions={
        <button type="button" className="btn primary lg block" onClick={confirm} disabled={busy || f <= 0}>
          {busy ? t("qty.adding") : t("portion.addTo", { meal: t(`meals.${meal}`) })}
        </button>
      }
    >
      <div className="field">
        <span>{t("recipe.portions")}</span>
        <div className="chip-row">
          {[0.5, 1, 1.5, 2].map((m) => (
            <button key={m} type="button" className={`chip${f === m ? " active" : ""}`} onClick={() => setFactor(m)}>
              {m}×
            </button>
          ))}
        </div>
        <input type="number" min="0.1" step="0.1" value={factor} onChange={(e) => setFactor(e.target.value)} aria-label={t("recipe.portions")} />
      </div>
      <div className="nutri-grid">
        <div className="nutri-cell kcal-info">
          <span className="nutri-name">kcal</span>
          <strong className="num">{Math.round(recipe.totals.kcal * f)}</strong>
        </div>
        {["protein", "carbs", "fat"].map((k) => (
          <div key={k} className="nutri-cell">
            <span className="nutri-name">
              <span className={`dot c-${k}`} aria-hidden="true" />
              {t(`dash.${k}`)}
            </span>
            <strong className="num">{(recipe.totals[k] * f).toFixed(1)} g</strong>
          </div>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}

/* Results with missing label values open the product page, which asks for them. */
const hasGaps = (p) => ["kcal", "protein", "carbs", "fat"].some((k) => p[`${k}_100g`] == null);

export default function AddFood() {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const toast = useToast();
  const confirmDialog = useConfirm();
  const [searchParams, setSearchParams] = useSearchParams();
  const date = searchParams.get("date") || todayISO();
  const meal = MEAL_TYPES.includes(searchParams.get("meal")) ? searchParams.get("meal") : guessMealByHour();
  const { data: day } = useDay(date);
  const searchRef = useRef(null);

  const [tab, setTab] = useState("recent");
  const [search, setSearch] = useState("");
  // answers remember which question they belong to, so a stale list never shows
  const [library, setLibrary] = useState({});
  const [local, setLocal] = useState({});
  const [off, setOff] = useState({});
  const [offRetry, setOffRetry] = useState(0);
  const [selected, setSelected] = useState(null);
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  const query = search.trim();
  const searching = query.length >= 2;

  const libraryKey = searching ? `search:${query}` : tab;
  const { foods, recipes, error } = library.key === libraryKey ? library : {};
  const offKey = `${query}|${offRetry}`;
  const { results: offResults, error: offError } = off.key === offKey ? off : {};
  const offLoading = query.length >= 3 && off.key !== offKey;

  // own library (tab list, or library matches while searching)
  useEffect(() => {
    let alive = true;
    const load = () =>
      (libraryKey === "recipes" ? api.listRecipes() : api.listFoods(searching ? "saved" : tab, searching ? query : ""))
        .then((data) => alive && setLibrary({ key: libraryKey, ...data }))
        .catch((err) => alive && setLibrary({ key: libraryKey, error: err.message || t("add.loadError") }));
    const timer = setTimeout(load, searching ? 250 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [libraryKey, tab, query, searching, t]);

  // Colombian and everyday foods: our own list, so it answers at once
  const localKey = `${lang}|${query}`;
  const localFoods = local.key === localKey ? local.foods : [];
  useEffect(() => {
    if (!searching) return;
    let alive = true;
    const timer = setTimeout(() => {
      // an extra list: if it fails, the other two still work
      api.searchLocalFoods(query, lang).then((data) => alive && setLocal({ key: localKey, foods: data.foods })).catch(() => {});
    }, 200);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [searching, query, lang, localKey]);

  // OpenFoodFacts text search (debounced, min 3 chars)
  useEffect(() => {
    if (query.length < 3) return;
    let alive = true;
    const timer = setTimeout(() => {
      api
        .searchProducts(query)
        .then((data) => alive && setOff({ key: offKey, results: data.products }))
        .catch((err) => alive && setOff({ key: offKey, error: err.message }));
    }, 450);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query, offKey]);

  function setMeal(m) {
    const next = { meal: m };
    if (date !== todayISO()) next.date = date;
    setSearchParams(next, { replace: true });
  }

  function done(name, mealType, newEntryIds = []) {
    toast(t("toast.added", { name, meal: t(`meals.${mealType}`) }), {
      action: { label: t("toast.addMore"), onClick: () => navigate(`/add?date=${date}&meal=${mealType}`) },
    });
    navigate(`/diary${date !== todayISO() ? `?date=${date}` : ""}#meal-${mealType}`, {
      state: { newEntryIds },
    });
  }

  async function addSelected(grams, mealType) {
    const food = selected;
    let entry;
    if (food.ref_id && !food.id) {
      // the server fills in its own values for this food
      const { name, kcal_100g, protein_100g, carbs_100g, fat_100g, ref_id } = food;
      entry = await api.addEntry({ date, meal_type: mealType, grams, food: { name, kcal_100g, protein_100g, carbs_100g, fat_100g, ref_id } });
    } else if (food._off) {
      entry = await api.addEntry({
        date,
        meal_type: mealType,
        grams,
        food: {
          name: food.name,
          brand: food.brand,
          barcode: food.barcode,
          image_url: food.image,
          source: "off",
          kcal_100g: food.kcal_100g,
          protein_100g: food.protein_100g,
          carbs_100g: food.carbs_100g,
          fat_100g: food.fat_100g,
          fiber_100g: food.fiber_100g,
          sugar_100g: food.sugar_100g,
          sodium_100g: food.sodium_100g,
          serving_size_g: food.serving_size_g,
        },
      });
    } else {
      entry = await api.addEntry({ date, meal_type: mealType, grams, food_id: food.id });
    }
    done(food.name, mealType, [entry.id]);
  }

  async function logRecipe(recipe, factor) {
    await api.logRecipe(recipe.id, date, meal, factor);
    done(recipe.name, meal);
  }

  async function deleteFood(food) {
    const ok = await confirmDialog({
      title: t("confirm.removeFoodTitle"),
      message: t("add.deleteFood", { name: food.name }),
      confirmLabel: t("meal.remove"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deleteFood(food.id);
      setLibrary((prev) => ({ ...prev, foods: prev.foods?.filter((f) => f.id !== food.id) }));
      toast(t("toast.foodRemoved", { name: food.name }));
    } catch (err) {
      toast.error(err.message);
    }
  }

  const q = `date=${date}&meal=${meal}`;
  const remainingKcal = day ? day.goals.kcal - day.totals.kcal : null;

  return (
    <div className="narrow add-page">
      <PageHeader title={t("add.title")} subtitle={date === todayISO() ? t("add.subtitleToday") : t("add.subtitleDate", { date: formatDate(date) })} />

      <div className="field">
        <span id="meal-label">{t("add.addingTo")}</span>
        <Segmented
          block
          label={t("add.addingTo")}
          value={meal}
          onChange={setMeal}
          options={MEAL_TYPES.map((m) => ({ value: m, label: t(`meals.${m}`) }))}
        />
      </div>

      <div className="search-field">
        <Icon name="search" size={20} />
        <input
          ref={searchRef}
          type="search"
          enterKeyHint="search"
          placeholder={t("add.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label={t("add.searchPlaceholder")}
          autoComplete="off"
        />
      </div>

      <div className="method-row">
        <Link to={`/scan?${q}`} className="method">
          <Icon name="scan" size={20} />
          <span>{t("dash.scan")}</span>
        </Link>
        <Link to={`/photo?${q}`} className="method">
          <Icon name="camera" size={20} />
          <span>{t("dash.photo")}</span>
        </Link>
        <Link to={`/manual?${q}`} className="method">
          <Icon name="pencil" size={20} />
          <span>{t("add.create")}</span>
        </Link>
      </div>

      {error && <ErrorBox message={error} />}

      {searching ? (
        <>
          <section aria-labelledby="mine-title" className="stack-sm">
            <h2 id="mine-title" className="list-title">{t("add.yourFoods")}</h2>
            {!foods ? (
              <Loading />
            ) : foods.length === 0 ? (
              <p className="muted small">{t("add.noOwnMatch", { q: query })}</p>
            ) : (
              <ul className="card flush food-results">
                {foods.map((food) => (
                  <FoodRow key={food.id} food={food} onSelect={setSelected} />
                ))}
              </ul>
            )}
          </section>

          {localFoods.length > 0 && (
            <section aria-labelledby="local-title" className="stack-sm">
              <h2 id="local-title" className="list-title">{t("local.title")}</h2>
              <ul className="card flush food-results">
                {localFoods.map((food) => <FoodRow key={food.ref_id} food={food} onSelect={setSelected} />)}
              </ul>
            </section>
          )}

          <section aria-labelledby="off-title" className="stack-sm">
            <h2 id="off-title" className="list-title">
              {t("add.offResults")}
            </h2>
            {query.length < 3 && <p className="muted small">{t("add.keepTyping")}</p>}
            {offLoading && <Loading label={t("add.offSearching")} />}
            {!offLoading && offError && (
              <ErrorBox message={offError} onRetry={() => setOffRetry((n) => n + 1)} retryLabel={t("common.retry")} />
            )}
            {!offLoading && !offError && offResults && offResults.length === 0 && (
              <EmptyState
                icon="search"
                title={t("add.noResultsTitle")}
                text={t("add.offNone", { q: query })}
                action={
                  <Link to={`/manual?${q}`} className="btn sm">
                    {t("add.create")}
                  </Link>
                }
              />
            )}
            {!offLoading && offResults && offResults.length > 0 && (
              <ul className="card flush food-results">
                {offResults.map((p) => (
                  <FoodRow key={p.barcode} food={{ ...p, id: p.barcode, image_url: p.image }} onSelect={() => (hasGaps(p) ? navigate(`/product/${p.barcode}?${q}`) : setSelected({ ...p, _off: true }))} />
                ))}
              </ul>
            )}
          </section>
        </>
      ) : (
        <section className="stack-sm">
          <div className="tabs" role="tablist" aria-label={t("add.lists")}>
            {TABS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`tab${tab === key ? " active" : ""}`}
                onClick={() => setTab(key)}
              >
                {t(`add.${key}`)}
              </button>
            ))}
          </div>

          {tab === "recipes" ? (
            !recipes ? (
              !error && <Loading />
            ) : recipes.length === 0 ? (
              <EmptyState
                icon="chefHat"
                title={t("add.noRecipesTitle")}
                text={t("add.noRecipes")}
                action={
                  <Link to="/recipes" className="btn sm">
                    {t("add.manageRecipes")}
                  </Link>
                }
              />
            ) : (
              <>
                <ul className="card flush food-results">
                  {recipes.map((r) => (
                    <li key={r.id} className="food-row">
                      <button type="button" className="list-item" onClick={() => setSelectedRecipe(r)}>
                        <span className="food-thumb placeholder" aria-hidden="true">
                          <Icon name="chefHat" size={16} />
                        </span>
                        <span className="list-item-main">
                          <span className="list-item-title">{r.name}</span>
                          <span className="list-item-sub">{t("recipes.items", { n: r.items.length })}</span>
                        </span>
                        <span className="list-item-side kcal-info">
                          <strong>{Math.round(r.totals.kcal)}</strong>
                          <span className="xs muted">kcal</span>
                        </span>
                        <span className="food-row-add" aria-hidden="true">
                          <Icon name="plus" size={18} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <Link to="/recipes" className="btn ghost sm" style={{ alignSelf: "flex-start" }}>
                  {t("add.manageRecipes")}
                </Link>
              </>
            )
          ) : !foods ? (
            !error && <Loading />
          ) : foods.length === 0 ? (
            <EmptyState
              icon={tab === "scanned" ? "scan" : "search"}
              title={t("add.emptyTitle")}
              text={t(tab === "scanned" ? "add.emptyHintScan" : "add.emptyHintSearch")}
              action={
                <button type="button" className="btn sm" onClick={() => searchRef.current?.focus()}>
                  {t("add.startSearching")}
                </button>
              }
            />
          ) : (
            <ul className="card flush food-results">
              {foods.map((food) => (
                <FoodRow
                  key={food.id}
                  food={food}
                  onSelect={setSelected}
                  onDelete={tab === "saved" ? deleteFood : undefined}
                  deleteLabel={t("add.removeFromLibrary", { name: food.name })}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {selected && (
        <PortionSheet
          food={selected}
          initialMeal={meal}
          remainingKcal={remainingKcal}
          onAdd={addSelected}
          onClose={() => setSelected(null)}
        />
      )}
      {selectedRecipe && (
        <RecipeLogDialog recipe={selectedRecipe} meal={meal} onConfirm={logRecipe} onCancel={() => setSelectedRecipe(null)} />
      )}
    </div>
  );
}
