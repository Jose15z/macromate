import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as api from "../api";
import Icon from "../components/Icon";
import PortionChips from "../components/PortionChips";
import { PageHeader, Segmented } from "../components/ui/Basics";
import { useToast } from "../components/ui/Feedback";
import Creature from "../game/art/Creature";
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

/* How sure the model says it is, in words. The number is not a measured
   accuracy, so a percentage would promise more than we know. */
const sureness = (c) => (c >= 0.8 ? "sure" : c >= 0.5 ? "maybe" : "unsure");
const MACRO_FIELDS = [["kcal_100g", "kcal"], ["protein_100g", "protein"], ["carbs_100g", "carbs"], ["fat_100g", "fat"]];

function DetectedFood({ item, onChange }) {
  const { t } = useT();
  const m = itemMacros(item);
  const grams = Number(item.estimated_grams) || 0;
  const kcalAt = (g) => Math.round(((Number(item.kcal_100g) || 0) * g) / 100);
  const hasRange = !item.gramsEdited && item.grams_low > 0 && item.grams_high > item.grams_low;
  const level = sureness(item.confidence);
  const source = item.valuesEdited ? t("src.edited") : item.source === "usda" ? t("src.usda", { name: item.source_name }) : item.source === "recipe" ? t("src.recipe", { name: item.source_name }) : t("src.aiValues");
  return (
    <li className={`detected-item${item.included ? "" : " excluded"}`}>
      <div className="detected-head">
        <input type="checkbox" checked={item.included} onChange={(e) => onChange({ included: e.target.checked })} aria-label={t("photo.include", { name: item.name })} />
        <input className="detected-name" value={item.name} maxLength={200} aria-label={t("photo.name")} onChange={(e) => onChange({ name: e.target.value })} />
        <span className={`sure sure-${level}`}>{t(`photo.${level}`)}</span>
      </div>
      <div className="detected-amount">
        <label>
          <span className="small strong">{t("photo.portion")}</span>
          <span className="input-with-unit"><input type="number" inputMode="decimal" min="1" max="5000" value={item.estimated_grams} onChange={(e) => onChange({ estimated_grams: e.target.value, gramsEdited: true })} /><span className="unit">g</span></span>
        </label>
        <div><strong className="detected-kcal num kcal-info">{Math.round(m.kcal)} kcal</strong><span className="small muted num">P {m.protein.toFixed(1)} · C {m.carbs.toFixed(1)} · F {m.fat.toFixed(1)}</span></div>
      </div>
      <PortionChips portions={item.portions} grams={item.estimated_grams} onPick={(n) => onChange({ estimated_grams: n, gramsEdited: true })} />
      {hasRange && (
        <div className="range">
          <span className="range-bar" aria-hidden="true"><i style={{ left: `${Math.max(0, Math.min(100, ((grams - item.grams_low) / (item.grams_high - item.grams_low)) * 100))}%` }} /></span>
          <span className="small muted">{t("photo.range", { a: Math.round(item.grams_low), b: Math.round(item.grams_high) })}<span className="kcal-info"> · {t("photo.kcalRange", { a: kcalAt(item.grams_low), b: kcalAt(item.grams_high) })}</span></span>
        </div>
      )}
      <details>
        <summary className="small">{t("photo.values")} · <span className="muted">{source}</span></summary>
        <div className="detected-fields">
          {MACRO_FIELDS.map(([field, k]) => (
            <label key={field}>{k === "kcal" ? "kcal" : `${t(`dash.${k}`)} (g)`}
              <input type="number" inputMode="decimal" min="0" step="any" value={item[field]} onChange={(e) => onChange({ [field]: e.target.value, valuesEdited: true })} />
            </label>
          ))}
        </div>
      </details>
    </li>
  );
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
  const request = useRef(null);
  const saved = useRef([]); // entries already stored, so a retry never doubles them

  const [quota, setQuota] = useState(null);
  const refreshQuota = () => api.getAiUsage().then(setQuota).catch(() => {}); // only a hint: the server enforces it

  useEffect(() => { refreshQuota(); }, []);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  async function pickFile(e) {
    const f = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!f) return;
    setResult(null);
    setItems([]);
    setError("");
    saved.current = [];
    setPreparing(true);
    try {
      const prepared = await prepareImage(f);
      setFile(prepared);
      setPreviewUrl(URL.createObjectURL(prepared));
    } finally {
      setPreparing(false);
    }
  }

  async function analyze() {
    if (!file) return;
    const controller = new AbortController();
    request.current = controller;
    setAnalyzing(true);
    setError("");
    try {
      const data = await api.recognizePhoto(file, controller.signal);
      setResult(data);
      setItems((data.foods || []).map((f, i) => ({ ...f, _key: i, included: true })));
    } catch (err) {
      const { code, limit, hours } = err.data || {};
      if (!controller.signal.aborted) setError(code === "daily_user" ? t("limit.user", { limit, hours }) : code === "daily_service" ? t("limit.service", { hours }) : err.message || t("photo.analyzeError"));
    } finally {
      if (request.current === controller) setAnalyzing(false);
      refreshQuota();
    }
  }

  const change = (key, fields) => setItems((prev) => prev.map((it) => (it._key === key ? { ...it, ...fields } : it)));
  const included = items.filter((it) => it.included);
  const totals = included.map(itemMacros).reduce((a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const badPortion = included.some((it) => !(Number(it.estimated_grams) > 0));

  async function confirm() {
    if (included.length === 0 || badPortion) return;
    setSaving(true);
    setError("");
    try {
      for (const item of included) {
        if (saved.current.some((s) => s.key === item._key)) continue;
        const entry = await api.addEntry({
          date,
          meal_type: meal,
          grams: Number(item.estimated_grams),
          food: {
            name: item.name.trim() || t("photo.name"),
            source: "ai",
            kcal_100g: Number(item.kcal_100g) || 0,
            protein_100g: Number(item.protein_100g) || 0,
            carbs_100g: Number(item.carbs_100g) || 0,
            fat_100g: Number(item.fat_100g) || 0,
            fiber_100g: item.fiber_100g ?? null,
          },
        });
        saved.current.push({ key: item._key, id: entry.id });
      }
      toast(t("toast.photoAdded", { meal: t(`meals.${meal}`) }));
      navigate(`/diary?date=${date}#meal-${meal}`, { state: { newEntryIds: saved.current.map((s) => s.id) } });
    } catch (err) {
      setError(err.message || t("photo.saveError"));
      setSaving(false);
    }
  }

  const manual = `/manual?date=${date}&meal=${meal}`;
  const nothing = result && items.length === 0;
  const pose = analyzing ? "playing" : items.length ? "happy" : "idle";

  return (
    <div className="photo-page narrow stack">
      <button type="button" className="btn ghost sm back-btn" onClick={() => navigate(-1)}>
        <Icon name="chevronLeft" size={16} />
        {t("common.backPlain")}
      </button>
      <PageHeader title={t("photo.title")} subtitle={t("photo.intro")} />

      {/* Two separate inputs: `capture` forces the camera on phones, so the
          library picker must be its own input WITHOUT the capture attribute. */}
      <input ref={cameraInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" capture="environment" hidden onChange={pickFile} data-testid="camera" />
      <input ref={libraryInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={pickFile} data-testid="library" />

      <div className={`photo-stage${previewUrl ? " has-photo" : ""}`}>
        {previewUrl && <img src={previewUrl} alt="" />}
        {analyzing && <span className="scan-line" aria-hidden="true" />}
        <div className="photo-helper">
          <Creature form="toastle" accessory="glasses" pose={pose} size={previewUrl ? 104 : 170} />
          <p className="bubble" role="status">{preparing ? t("photo.preparing") : analyzing ? t("photo.looking") : items.length ? t("photo.detectedHint") : nothing ? result.message || t("photo.noFoods") : t("photo.helper")}</p>
        </div>
      </div>

      {!previewUrl && (
        <div className="photo-pickers">
          <button type="button" className="btn primary big" onClick={() => cameraInputRef.current.click()} disabled={preparing}><Icon name="camera" />{t("photo.take")}</button>
          <button type="button" className="btn big" onClick={() => libraryInputRef.current.click()} disabled={preparing}><Icon name="image" />{t("photo.upload")}</button>
          <button type="button" className="btn ghost" onClick={() => navigate(manual)}>{t("photo.byHand")}</button>
        </div>
      )}

      {previewUrl && !items.length && (
        <div className="photo-pickers">
          {analyzing ? <button type="button" className="btn big" onClick={() => { request.current?.abort(); setAnalyzing(false); }}>{t("photo.stop")}</button>
            : !result && <button type="button" className="btn primary big" onClick={analyze} disabled={preparing}>{t("photo.analyze")}</button>}
          {!analyzing && <div className="row wrap">
            <button type="button" className="btn grow" onClick={() => cameraInputRef.current.click()} disabled={preparing}>{t("photo.retake")}</button>
            <button type="button" className="btn grow" onClick={() => libraryInputRef.current.click()} disabled={preparing}>{t("photo.chooseAnother")}</button>
            <button type="button" className={`btn grow${nothing || error ? " primary" : ""}`} onClick={() => navigate(manual)}>{t("photo.byHand")}</button>
          </div>}
        </div>
      )}
      {quota?.available && <p className="small strong">{t("limit.left", { n: quota.photos.left, total: quota.photos.limit })}</p>}
      {!items.length && <p className="small muted">{t("photo.privacy")}</p>}
      {error && <div className="alert danger" role="alert"><Icon name="alert" size={18} /><span>{error}</span></div>}

      {items.length > 0 && (
        <section className="card stack" aria-labelledby="detected-title">
          <h2 id="detected-title">{t("photo.detected")}</h2>
          <p className="note warn small">{t("photo.estimateNote")}</p>
          <ul className="detected">{items.map((item) => <DetectedFood key={item._key} item={item} onChange={(f) => change(item._key, f)} />)}</ul>
          <div className="field"><span>{t("photo.addToMeal")}</span><Segmented block label={t("photo.addToMeal")} value={meal} onChange={setMeal} options={MEAL_TYPES.map((m) => ({ value: m, label: t(`meals.${m}`) }))} /></div>
          <div className="macro-preview"><span>{t("photo.total")}<span className="kcal-info">: {Math.round(totals.kcal)} kcal</span></span><span>P {totals.protein.toFixed(1)} g</span><span>C {totals.carbs.toFixed(1)} g</span><span>F {totals.fat.toFixed(1)} g</span></div>
          <button type="button" className="btn primary lg block" onClick={confirm} disabled={saving || included.length === 0 || badPortion}>{saving ? t("common.saving") : t("photo.addN", { n: included.length })}</button>
          <button type="button" className="btn ghost" onClick={() => libraryInputRef.current.click()} disabled={saving}>{t("photo.chooseAnother")}</button>
        </section>
      )}
    </div>
  );
}
