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

/* Result of a barcode scan or manual code entry. */
export default function Product() {
  const { barcode } = useParams();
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

  useEffect(() => {
    let alive = true;
    setProduct(null);
    setLoadError("");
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
  const extras = [
    product.fiber_100g != null && [t("product.fiber"), `${(product.fiber_100g * scale).toFixed(1)} g`],
    product.sugar_100g != null && [t("product.sugar"), `${(product.sugar_100g * scale).toFixed(1)} g`],
    product.sodium_100g != null && [t("product.sodium"), `${(product.sodium_100g * scale).toFixed(2)} g`],
  ].filter(Boolean);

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
          source: "off",
          kcal_100g: product.kcal_100g,
          protein_100g: product.protein_100g,
          carbs_100g: product.carbs_100g,
          fat_100g: product.fat_100g,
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
        <PortionPanel
          food={product}
          meal={meal}
          onMealChange={setMeal}
          grams={grams}
          onGramsChange={setGrams}
          remainingKcal={day ? day.goals.kcal - day.totals.kcal : null}
        />
        {extras.length > 0 && (
          <dl className="extras">
            {extras.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className="num">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {addError && <p className="error">{addError}</p>}
        <button type="button" className="btn primary lg block" onClick={handleAdd} disabled={saving}>
          {saving ? t("qty.adding") : t("portion.addTo", { meal: t(`meals.${meal}`) })}
        </button>
      </section>
    </div>
  );
}
