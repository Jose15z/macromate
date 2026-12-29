import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import * as api from "../api";
import Icon from "../components/Icon";
import Loading from "../components/Loading";
import { PortionPanel } from "../components/PortionSheet";
import { EmptyState } from "../components/ui/Basics";
import { useToast } from "../components/ui/Feedback";
import { guessMealByHour, useDay } from "../hooks";
import { useT } from "../i18n";
import { MEAL_TYPES, todayISO } from "../utils";

const CORE = ["kcal", "protein", "carbs", "fat"];

/* Result of a barcode scan or manual code entry. */
/* Keyed by barcode, so another product always starts from a clean page. */
export default function Product() {
  const { barcode } = useParams();
  return <ProductDetails key={barcode} barcode={barcode} />;
}

function ProductDetails({ barcode }) {
  const { t } = useT();
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const date = searchParams.get("date") || todayISO();
  const initialMeal = MEAL_TYPES.includes(searchParams.get("meal")) ? searchParams.get("meal") : guessMealByHour();
  const { data: day } = useDay(date);

  const [product, setProduct] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [addError, setAddError] = useState("");
  const [grams, setGrams] = useState(100);
  const [meal, setMeal] = useState(initialMeal);
  const [saving, setSaving] = useState(false);
  const [filled, setFilled] = useState({}); // values the person copied from the package

  useEffect(() => {
    let alive = true;
    api
      .fetchProduct(barcode)
      .then((data) => {
        if (!alive) return;
        setProduct(data);
        if (data.serving_size_g) setGrams(Math.round(data.serving_size_g));
      })
      .catch((err) => alive && setLoadError(err.message || t("product.notFound")));
    return () => {
      alive = false;
    };
  }, [barcode, t]);

  if (loadError)
    return (
      <div className="narrow">
        <section className="card">
          <EmptyState
            icon="scan"
            title={t("product.notFoundTitle")}
            text={`${loadError}. ${t("product.stillManual")}`}
            action={
              <div className="row">
                <button type="button" className="btn ghost" onClick={() => navigate(-1)}>
                  {t("common.backPlain")}
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => navigate(`/manual?date=${date}&meal=${meal}&barcode=${encodeURIComponent(barcode)}`)}
                >
                  {t("product.enterManually")}
                </button>
              </div>
            }
          />
        </section>
      </div>
    );

  if (!product) return <Loading label={t("product.loading")} />;

  const scale = (Number(grams) || 0) / 100;
  const missing = CORE.filter((k) => product[`${k}_100g`] == null);
  const typed = (k) => (filled[k] === undefined || filled[k] === "" || Number(filled[k]) < 0 ? null : Number(filled[k]));
  const food = { ...product, ...Object.fromEntries(missing.map((k) => [`${k}_100g`, typed(k)])) };
  const incomplete = CORE.some((k) => food[`${k}_100g`] == null);
  const nameOf = (k) => (k === "kcal" ? t("product.calories") : t(`dash.${k}`));
  const rows = [
    ...CORE.map((k) => [nameOf(k), food[`${k}_100g`], k === "kcal" ? "kcal" : "g", k === "kcal" ? 0 : 1]),
    [t("product.fiber"), product.fiber_100g, "g", 1],
    [t("product.sugar"), product.sugar_100g, "g", 1],
    [t("product.sodium"), product.sodium_100g, "g", 2],
  ];
  const show = (v, unit, digits) => (v == null ? <span className="muted">{t("label.unknown")}</span> : `${v.toFixed(digits)} ${unit}`);

  async function handleAdd() {
    const g = Number(grams);
    if (!g || g <= 0) {
      setAddError(t("portion.invalid"));
      return;
    }
    setSaving(true);
    setAddError("");
    try {
      const entry = await api.addEntry({
        date,
        meal_type: meal,
        grams: g,
        food: {
          name: product.name,
          brand: product.brand,
          barcode: product.barcode,
          image_url: product.image,
          source: missing.length ? "manual" : "off",
          kcal_100g: food.kcal_100g,
          protein_100g: food.protein_100g,
          carbs_100g: food.carbs_100g,
          fat_100g: food.fat_100g,
          fiber_100g: product.fiber_100g,
          sugar_100g: product.sugar_100g,
          sodium_100g: product.sodium_100g,
          serving_size_g: product.serving_size_g,
        },
      });
      toast(t("toast.added", { name: product.name, meal: t(`meals.${meal}`) }), {
        action: { label: t("toast.scanAnother"), onClick: () => navigate(`/scan?date=${date}&meal=${meal}`) },
      });
      navigate(`/diary${date !== todayISO() ? `?date=${date}` : ""}#meal-${meal}`, {
        state: { newEntryIds: [entry.id] },
      });
    } catch (err) {
      setAddError(err.message || t("product.failed"));
      setSaving(false);
    }
  }

  return (
    <div className="narrow stack">
      <button type="button" className="btn ghost sm back-btn" onClick={() => navigate(-1)}>
        <Icon name="chevronLeft" size={16} />
        {t("common.backPlain")}
      </button>

      <section className="card product-head">
        {product.image ? (
          <img src={product.image} alt="" className="product-img" />
        ) : (
          <span className="product-img placeholder" aria-hidden="true">
            <Icon name="utensils" size={28} />
          </span>
        )}
        <div className="stack-sm grow">
          <h1 className="product-title">{product.name}</h1>
          {product.brand && <p className="muted">{product.brand}</p>}
          <p className="faint small num">{t("product.barcode", { code: product.barcode })}</p>
        </div>
      </section>

      <section className="card stack">
        {(product.warnings || []).length > 0 && (
          <div className="note warn" role="note">
            <b>{t("label.check")}</b>
            {product.warnings.map((w) => <p key={w}>{t(`label.warn.${w}`)}</p>)}
          </div>
        )}
        {missing.length > 0 && (
          <fieldset className="note warn missing">
            <legend className="strong">{t("label.missing")}</legend>
            <p className="small">{t("label.missingText", { list: missing.map((k) => nameOf(k).toLowerCase()).join(", ") })}</p>
            <div className="missing-fields">
              {missing.map((k) => (
                <label key={k}>
                  <span className="small">{t("label.fill", { name: nameOf(k) })}</span>
                  <span className="input-with-unit"><input type="number" inputMode="decimal" min="0" max={k === "kcal" ? 950 : 100} step="any" value={filled[k] ?? ""} onChange={(e) => setFilled({ ...filled, [k]: e.target.value })} /><span className="unit">{k === "kcal" ? "kcal" : "g"}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <PortionPanel
          food={food}
          meal={meal}
          onMealChange={setMeal}
          grams={grams}
          onGramsChange={setGrams}
          remainingKcal={day ? day.goals.kcal - day.totals.kcal : null}
        />
        <div className="table-wrap">
          <table className="data-table label-table">
            <thead><tr><th scope="col">{t("label.nutrient")}</th><th scope="col" className="num">{t("label.per100")}</th><th scope="col" className="num">{t("label.portion", { n: Number(grams) || 0 })}</th></tr></thead>
            <tbody>{rows.map(([name, v, unit, digits]) => <tr key={name}><th scope="row">{name}</th><td className="num">{show(v, unit, digits)}</td><td className="num">{show(v == null ? null : v * scale, unit, digits)}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="small muted">{t("src.off")}</p>
        {addError && <p className="error">{addError}</p>}
        <button type="button" className="btn primary lg block" onClick={handleAdd} disabled={saving || incomplete}>
          {saving ? t("qty.adding") : t("portion.addTo", { meal: t(`meals.${meal}`) })}
        </button>
      </section>
    </div>
  );
}
