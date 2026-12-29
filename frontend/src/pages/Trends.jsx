import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as api from "../api";
import { useAuth, usePrefs } from "../AuthContext";
import { useGame } from "../game/GameContext";
import * as gameApi from "../game/api";
import Icon from "../components/Icon";
import { EmptyState, ErrorBox, PageHeader, Segmented } from "../components/ui/Basics";
import { BarChart, LineChart } from "../components/ui/Charts";
import { useToast } from "../components/ui/Feedback";
import InfoTip from "../components/ui/InfoTip";
import MacroRow from "../components/ui/MacroRow";
import { computeStreak, useRange } from "../hooks";
import { useT } from "../i18n";
import { dayStatus, shiftDate, todayISO } from "../utils";

function Stat({ label, value, unit, hint, tone, info }) {
  return (
    <div className={`stat card${tone ? ` tone-${tone}` : ""}`}>
      <span className="stat-label">
        {label}
        {info && <InfoTip text={info} align="start" />}
      </span>
      <span className="stat-value num">
        {value}
        {unit && <span className="stat-unit">{unit}</span>}
      </span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

function WeightCard() {
  const { t } = useT();
  const toast = useToast();
  const [weights, setWeights] = useState(null);
  const [error, setError] = useState("");
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  function load() {
    setError("");
    api
      .listWeights(shiftDate(todayISO(), -89), todayISO())
      .then((w) => setWeights(w.weights))
      .catch((err) => setError(err.message));
  }
  useEffect(load, []);

  async function save(e) {
    e.preventDefault();
    const v = Number(value);
    if (!v || v < 20 || v > 500) {
      toast.error(t("trends.weightInvalid"));
      return;
    }
    setSaving(true);
    try {
      await api.upsertWeight(todayISO(), v);
      setValue("");
      toast(t("toast.weightSaved", { n: v }));
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const last = weights?.[weights.length - 1];
  const first = weights?.[0];
  const delta = last && first && weights.length > 1 ? Math.round((last.weight_kg - first.weight_kg) * 10) / 10 : null;

  return (
    <section className="card span-12" aria-labelledby="weight-title">
      <div className="card-head">
        <div className="stack-sm">
          <h2 id="weight-title">{t("trends.weight")}</h2>
          {delta != null && (
            <p className="muted small num">{t("trends.weightDelta", { n: `${delta > 0 ? "+" : ""}${delta}` })}</p>
          )}
        </div>
      </div>
      <form className="weight-form" onSubmit={save}>
        <span className="input-with-unit grow">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="20"
            max="500"
            placeholder={t("trends.weightPlaceholder")}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label={t("trends.weightKg")}
          />
          <span className="unit">kg</span>
        </span>
        <button className="btn primary" disabled={saving || !value}>
          {saving ? t("common.saving") : t("trends.logWeight")}
        </button>
      </form>
      {error && <ErrorBox message={error} onRetry={load} retryLabel={t("common.retry")} />}
      {weights && weights.length === 0 && <EmptyState icon="trendingUp" text={t("trends.noWeights")} />}
      {weights && weights.length > 0 && (
        <LineChart
          points={weights.map((w) => ({ date: w.date, value: w.weight_kg }))}
          unit="kg"
          decimals={1}
          color="var(--text-2)"
          label={t("trends.weight")}
          width={1100}
          height={200}
        />
      )}
    </section>
  );
}

function DayByDay({ days, hideCalories }) {
  const { t, lang } = useT();
  const toast = useToast();
  const download = (format) => api.downloadExport(format).catch((err) => toast.error(err.message));
  const n = (v) => Math.round(v).toLocaleString();
  return (
    <section className="card flush span-12" aria-labelledby="day-by-day">
      <div className="card-head padded">
        <div className="stack-sm"><h2 id="day-by-day">{t("rep.title")}</h2><p className="muted small">{t("rep.sub")}</p></div>
        <div className="row wrap"><button type="button" className="btn sm" onClick={() => download("csv")}>{t("rep.csv")}</button><button type="button" className="btn sm" onClick={() => download("json")}>{t("rep.json")}</button></div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th scope="col">{t("rep.day")}</th><th scope="col">{t("rep.status")}</th>{!hideCalories && <th scope="col" className="num">kcal</th>}{["protein", "carbs", "fat"].map((k) => <th key={k} scope="col" className="num">{t(`dash.${k}`)}</th>)}</tr></thead>
          <tbody>
            {[...days].reverse().map((d) => {
              const status = dayStatus(d);
              return (
                <tr key={d.date} className={d.empty ? "is-empty" : ""}>
                  <th scope="row"><Link to={`/diary?date=${d.date}`} className="link">{new Date(`${d.date}T12:00:00`).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" })}</Link></th>
                  <td><span className={`tag-mini st-${status}`} title={status === "partial" ? t("rep.partialHint") : undefined}>{t(`rep.${status}`)}</span>{d.estimated > 0 && <span className="tag-mini">{t("rep.estimated")}</span>}</td>
                  {!hideCalories && <td className="num">{d.empty ? "—" : n(d.kcal)}</td>}
                  {["protein", "carbs", "fat"].map((k) => <td key={k} className="num">{d.empty ? "—" : `${n(d[k])} g`}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function Trends() {
  const prefs = usePrefs();
  const { ready, act } = useGame();
  const told = useRef(false);
  useEffect(() => {
    if (!ready || told.current) return;
    told.current = true;
    act("report", () => gameApi.activity("view_report"), { quiet: true });
  }, [ready, act]);
  const { profile } = useAuth();
  const { t } = useT();
  const [range, setRange] = useState(7);
  const { data: days, error, reload } = useRange(30);

  const goals = {
    kcal: profile?.kcal_goal ?? 2000,
    protein: profile?.protein_goal ?? 150,
    carbs: profile?.carbs_goal ?? 250,
    fat: profile?.fat_goal ?? 70,
  };

  const view = useMemo(() => (days ? days.slice(-range) : null), [days, range]);
  const logged = view ? view.filter((d) => !d.empty) : [];
  const streak = days ? computeStreak(days.filter((d) => !d.empty).map((d) => d.date)) : 0;
  const avg = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const d of logged) for (const k of Object.keys(avg)) avg[k] += d[k];
  for (const k of Object.keys(avg)) avg[k] = logged.length ? avg[k] / logged.length : 0;
  const onTarget = logged.filter((d) => Math.abs(d.kcal - goals.kcal) <= goals.kcal * 0.1).length;

  return (
    <>
      <PageHeader
        title={t("trends.title")}
        subtitle={t("trends.subtitle")}
        actions={
          <Segmented
            label={t("trends.range")}
            value={range}
            onChange={setRange}
            options={[
              { value: 7, label: t("trends.days7") },
              { value: 30, label: t("trends.days30") },
            ]}
          />
        }
      />

      {error && <ErrorBox message={error} onRetry={() => reload()} retryLabel={t("common.retry")} />}

      {!days ? (
        <div className="grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton span-3-stat" style={{ height: 104 }} />
          ))}
        </div>
      ) : (
        <>
          <div className="stats">
            {!prefs.hide_calories && <Stat
              label={t("trends.avgCalories")}
              value={logged.length ? Math.round(avg.kcal).toLocaleString() : "—"}
              unit="kcal"
              hint={prefs.hide_targets ? t("rep.avgFrom", { n: logged.length }) : t("trends.goalIs", { n: Math.round(goals.kcal).toLocaleString() })}
              info={t("help.avgLogged")}
            />}
            <Stat
              label={t("trends.daysLogged")}
              value={`${logged.length}/${range}`}
              hint={t("trends.daysLoggedHint")}
            />
            {!prefs.hide_targets && !prefs.hide_calories && <Stat
              label={t("trends.onTarget")}
              value={logged.length ? `${onTarget}` : "—"}
              hint={t("trends.onTargetHint")}
              info={t("help.onTarget")}
            />}
            <Stat
              label={t("trends.streakLabel")}
              value={streak}
              unit={t("trends.daysUnit")}
              tone={streak >= 3 ? "gold" : undefined}
              hint={streak > 0 ? t("trends.streakHint") : t("trends.streakNone")}
            />
          </div>

          {logged.length === 0 ? (
            <section className="card">
              <EmptyState
                icon="barChart"
                title={t("trends.noDataTitle")}
                text={t("trends.noData")}
                action={
                  <Link to="/add" className="btn primary sm">
                    {t("home.logFood")}
                  </Link>
                }
              />
            </section>
          ) : (
            <div className="grid">
              {!prefs.hide_calories && <section className="card span-7" aria-labelledby="kcal-title">
                <div className="card-head">
                  <h2 id="kcal-title">{t("trends.calories")}</h2>
                  <span className="legend">
                    <span>
                      <span className="dot c-accent" /> {t("trends.legendLogged")}
                    </span>
                    <span>
                      <span className="dot" style={{ color: "var(--warning)" }} /> {t("trends.legendOver")}
                    </span>
                  </span>
                </div>
                <BarChart points={view.map((d) => ({ date: d.date, value: d.kcal }))} goal={prefs.hide_targets ? 0 : goals.kcal} label={t("trends.calories")} />
              </section>}

              <section className="card span-5" aria-labelledby="avg-title">
                <div className="card-head">
                  <h2 id="avg-title">
                    {t("trends.avg")}
                    <InfoTip text={t("help.avgLogged")} />
                  </h2>
                </div>
                <div className="stack">
                  <MacroRow name={t("dash.protein")} color="var(--protein)" consumed={avg.protein} goal={goals.protein} bare={prefs.hide_targets} />
                  <MacroRow name={t("dash.carbs")} color="var(--carbs)" consumed={avg.carbs} goal={goals.carbs} bare={prefs.hide_targets} />
                  <MacroRow name={t("dash.fat")} color="var(--fat)" consumed={avg.fat} goal={goals.fat} bare={prefs.hide_targets} />
                </div>
              </section>

              <DayByDay days={view} hideCalories={prefs.hide_calories} />

              <section className="card span-12" aria-labelledby="protein-trend">
                <div className="card-head">
                  <h2 id="protein-trend">
                    <Icon name="trendingUp" size={18} className="c-protein" />
                    {t("trends.protein")}
                  </h2>
                </div>
                {logged.length < 2 ? (
                  <EmptyState icon="trendingUp" text={t("chart.needTwo")} />
                ) : (
                  <LineChart
                    points={view.map((d) => ({ date: d.date, value: d.empty ? null : d.protein }))}
                    goal={prefs.hide_targets ? undefined : goals.protein}
                    unit="g"
                    color="var(--protein)"
                    label={t("trends.protein")}
                    width={1100}
                    height={200}
                  />
                )}
              </section>
            </div>
          )}

          <div className="grid">
            <WeightCard />
          </div>
        </>
      )}
    </>
  );
}
