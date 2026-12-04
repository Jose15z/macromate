import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as api from "../api";
import Icon from "../components/Icon";
import Loading from "../components/Loading";
import { PageHeader } from "../components/ui/Basics";
import { useToast } from "../components/ui/Feedback";
import { useT } from "../i18n";
import { MEAL_TYPES, logTarget } from "../utils";

function itemMacros(item) {
  const scale = (Number(item.estimated_grams) || 0) / 100;
  return {
    kcal: (Number(item.kcal_100g) || 0) * scale,
    protein: (Number(item.protein_100g) || 0) * scale,
    carbs: (Number(item.carbs_100g) || 0) * scale,
    fat: (Number(item.fat_100g) || 0) * scale,
  };
}

const MAX_DIMENSION = 1600;
const RESIZE_THRESHOLD_BYTES = 2 * 1024 * 1024;
// Formats every recognition provider accepts as-is
const PASSTHROUGH_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Downscale large photos client-side (phone cameras easily exceed the
 * upload limit) and normalize them to JPEG. Anything not already JPEG,
 * PNG or WebP (HEIC, GIF, unlabeled files) is re-encoded when the browser
 * can decode it. Falls back to the original file if it can't. */
async function prepareImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const largest = Math.max(img.naturalWidth, img.naturalHeight);
    if (
      PASSTHROUGH_TYPES.has(file.type) &&
      largest <= MAX_DIMENSION &&
      file.size <= RESIZE_THRESHOLD_BYTES
    ) {
      return file;
    }
    const scale = Math.min(1, MAX_DIMENSION / largest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85)
    );
    if (!blob) return file;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Photo() {
  const toast = useToast();
  const { t } = useT();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { date, meal: initialMeal } = logTarget(searchParams);

  const cameraInputRef = useRef(null);
  const libraryInputRef = useRef(null);
  const [meal, setMeal] = useState(initialMeal);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function pickFile(e) {
    const f = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!f) return;
    setResult(null);
    setItems([]);
    setError("");
    setPreparing(true);
    try {
      const prepared = await prepareImage(f);
      setFile(prepared);
      setPreviewUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(prepared);
      });
    } finally {
      setPreparing(false);
    }
  }

  async function analyze() {
    if (!file) return;
    setAnalyzing(true);
    setError("");
    try {
      const data = await api.recognizePhoto(file);
      setResult(data);
      setItems(
        (data.foods || []).map((f, i) => ({ ...f, _key: i, included: true }))
      );
    } catch (err) {
      setError(err.message || t("photo.analyzeError"));
    } finally {
      setAnalyzing(false);
    }
  }

  function updateItem(key, field, value) {
    setItems((prev) =>
      prev.map((it) => (it._key === key ? { ...it, [field]: value } : it))
    );
  }

  const included = items.filter((it) => it.included);
  const totals = included.reduce(
    (acc, it) => {
      const m = itemMacros(it);
      return {
        kcal: acc.kcal + m.kcal,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      };
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );

  async function confirm() {
    if (included.length === 0) return;
    setSaving(true);
    setError("");
    try {
      const newEntryIds = [];
      for (const item of included) {
        const entry = await api.addEntry({
          date,
          meal_type: meal,
          grams: Number(item.estimated_grams) || 100,
          food: {
            name: item.name || "Detected food",
            source: "ai",
            kcal_100g: Number(item.kcal_100g) || 0,
            protein_100g: Number(item.protein_100g) || 0,
            carbs_100g: Number(item.carbs_100g) || 0,
            fat_100g: Number(item.fat_100g) || 0,
          },
        });
        newEntryIds.push(entry.id);
      }
      toast(t("toast.photoAdded", { meal: t(`meals.${meal}`) }));
      navigate(`/diary?date=${date}#meal-${meal}`, { state: { newEntryIds } });
    } catch (err) {
      setError(err.message || t("photo.saveError"));
      setSaving(false);
    }
  }

  return (
    <div className="photo-page narrow stack">
      <button type="button" className="btn ghost sm back-btn" onClick={() => navigate(-1)}>
        <Icon name="chevronLeft" size={16} />
        {t("common.backPlain")}
      </button>
      <PageHeader title={t("photo.title")} subtitle={t("photo.intro")} />

      {/* Two separate inputs: `capture` forces the camera on phones, so the
          library picker must be its own input WITHOUT the capture attribute. */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        capture="environment"
        hidden
        onChange={pickFile}
      />
      <input
        ref={libraryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={pickFile}
      />

      {!previewUrl && (
        <div className="photo-pickers">
          <button
            className="btn primary big"
            onClick={() => cameraInputRef.current.click()}
            disabled={preparing}
          >
            <Icon name="camera" />
            {t("photo.take")}
          </button>
          <button
            className="btn big"
            onClick={() => libraryInputRef.current.click()}
            disabled={preparing}
          >
            <Icon name="image" />
            {t("photo.upload")}
          </button>
        </div>
      )}

      {preparing && <Loading label={t("photo.preparing")} />}

      {previewUrl && (
        <div className="photo-preview card">
          <img src={previewUrl} alt="" />
          <div className="dialog-actions">
            <button
              className="btn ghost"
              onClick={() => cameraInputRef.current.click()}
              disabled={analyzing || preparing}
            >
              {t("photo.retake")}
            </button>
            <button
              className="btn ghost"
              onClick={() => libraryInputRef.current.click()}
              disabled={analyzing || preparing}
            >
              {t("photo.chooseAnother")}
            </button>
            {!result && (
              <button
                className="btn primary"
                onClick={analyze}
                disabled={analyzing || preparing}
              >
                {analyzing ? t("photo.analyzing") : t("photo.analyze")}
              </button>
            )}
          </div>
        </div>
      )}

      {analyzing && <Loading label={t("photo.identifying")} />}
      {error && <div className="error card">{error}</div>}

      {result && !result.available && (
        <div className="empty card">
          <p>{result.message}</p>
          <button
            className="btn primary"
            onClick={() => navigate(`/manual?date=${date}&meal=${meal}`)}
          >
            {t("product.enterManually")}
          </button>
        </div>
      )}

      {result && result.available && items.length === 0 && (
        <div className="empty card">
          <p>{result.message || t("photo.noFoods")}</p>
          <button
            className="btn primary"
            onClick={() => navigate(`/manual?date=${date}&meal=${meal}`)}
          >
            {t("product.enterManually")}
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div className="card form">
          <h3>{t("photo.detected")}</h3>
          <p className="muted small">{t("photo.detectedHint")}</p>

          {items.map((item) => {
            const m = itemMacros(item);
            return (
              <div
                key={item._key}
                className={`detected-item${item.included ? "" : " excluded"}`}
              >
                <div className="detected-head">
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={item.included}
                      onChange={(e) => updateItem(item._key, "included", e.target.checked)}
                    />
                  </label>
                  <input
                    className="detected-name"
                    value={item.name}
                    onChange={(e) => updateItem(item._key, "name", e.target.value)}
                  />
                  <span className="muted small num">
                    {Math.round(item.confidence * 100)}%
                  </span>
                </div>
                <div className="detected-fields">
                  <label>
                    {t("photo.portion")}
                    <input
                      type="number" min="1"
                      value={item.estimated_grams}
                      onChange={(e) => updateItem(item._key, "estimated_grams", e.target.value)}
                    />
                  </label>
                  <label>
                    kcal/100g
                    <input
                      type="number" min="0" step="any"
                      value={item.kcal_100g}
                      onChange={(e) => updateItem(item._key, "kcal_100g", e.target.value)}
                    />
                  </label>
                  <label>
                    P/100g
                    <input
                      type="number" min="0" step="any"
                      value={item.protein_100g}
                      onChange={(e) => updateItem(item._key, "protein_100g", e.target.value)}
                    />
                  </label>
                  <label>
                    C/100g
                    <input
                      type="number" min="0" step="any"
                      value={item.carbs_100g}
                      onChange={(e) => updateItem(item._key, "carbs_100g", e.target.value)}
                    />
                  </label>
                  <label>
                    F/100g
                    <input
                      type="number" min="0" step="any"
                      value={item.fat_100g}
                      onChange={(e) => updateItem(item._key, "fat_100g", e.target.value)}
                    />
                  </label>
                </div>
                <div className="muted small num">
                  → {Math.round(m.kcal)} kcal · P {m.protein.toFixed(1)} · C{" "}
                  {m.carbs.toFixed(1)} · F {m.fat.toFixed(1)}
                </div>
              </div>
            );
          })}

          <label>
            {t("photo.addToMeal")}
            <div className="chip-row">
              {MEAL_TYPES.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip${m === meal ? " active" : ""}`}
                  onClick={() => setMeal(m)}
                >
                  {t(`meals.${m}`)}
                </button>
              ))}
            </div>
          </label>

          <div className="macro-preview">
            <span>{Math.round(totals.kcal)} kcal</span>
            <span>P {totals.protein.toFixed(1)} g</span>
            <span>C {totals.carbs.toFixed(1)} g</span>
            <span>F {totals.fat.toFixed(1)} g</span>
          </div>

          <div className="dialog-actions">
            <button className="btn ghost" onClick={() => navigate(-1)} disabled={saving}>
              {t("common.cancel")}
            </button>
            <button
              className="btn primary"
              onClick={confirm}
              disabled={saving || included.length === 0}
            >
              {saving ? t("common.saving") : t("photo.addN", { n: included.length })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
