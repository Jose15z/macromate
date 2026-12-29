import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, usePrefs } from "../AuthContext";
import CalorieOverview from "../components/CalorieOverview";
import Icon from "../components/Icon";
import SuggestDialog from "../components/SuggestDialog";
import WaterCard from "../components/WaterCard";
import { EmptyState, ErrorBox, PageHeader } from "../components/ui/Basics";
import { BarChart } from "../components/ui/Charts";
import { computeStreak, guessMealByHour, useDay, useRange, useWater } from "../hooks";
import { getLang, useT } from "../i18n";
import { MEAL_TYPES, todayISO } from "../utils";

const ONBOARD_KEY = "mm_onboarding_dismissed";
const ONBOARD_STEPS_KEY = "mm_onboarding_steps";

/* Steps stay done once completed (water is per day, so without this a
   finished checklist would reappear every morning). */
function readDoneSteps() {
  try {
    return new Set(JSON.parse(localStorage.getItem(ONBOARD_STEPS_KEY) || "[]"));
  } catch {
    return new Set();
  }
}
function saveDoneSteps(set) {
  try {
    localStorage.setItem(ONBOARD_STEPS_KEY, JSON.stringify([...set]));
  } catch {
    /* storage blocked */
  }
}
const DEFAULT_GOALS = { kcal: 2000, protein: 150, carbs: 250, fat: 70 };

function greetingKey() {
  const h = new Date().getHours();
  if (h < 12) return "home.morning";
  if (h < 19) return "home.afternoon";
  return "home.evening";
}

function longToday() {
  return new Date().toLocaleDateString(getLang() === "es" ? "es" : undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function OverviewSkeleton() {
  return (
    <div className="overview" aria-hidden="true">
      <div className="skeleton" style={{ width: 196, height: 196, borderRadius: "50%" }} />
      <div className="overview-body">
        <div className="skeleton" style={{ height: 56 }} />
        <div className="skeleton" style={{ height: 30 }} />
        <div className="skeleton" style={{ height: 30 }} />
        <div className="skeleton" style={{ height: 30 }} />
      </div>
    </div>
  );
}

function Onboarding({ profile, hasLogged, hasWater, onDismiss }) {
  const { t } = useT();
  const targetsSet =
    profile &&
    !(
      profile.kcal_goal === DEFAULT_GOALS.kcal &&
      profile.protein_goal === DEFAULT_GOALS.protein &&
      profile.carbs_goal === DEFAULT_GOALS.carbs &&
      profile.fat_goal === DEFAULT_GOALS.fat
    );
  const [remembered] = useState(readDoneSteps);
  const live = [Boolean(targetsSet), Boolean(hasLogged), Boolean(hasWater)];
  const done = live.map((d, i) => d || remembered.has(i));

  useEffect(() => {
    if (live.some((d, i) => d && !remembered.has(i))) {
      live.forEach((d, i) => d && remembered.add(i));
      saveDoneSteps(remembered);
    }
  });

  const steps = [
    { done: done[0], title: t("onboard.s1"), text: t("onboard.s1Text"), to: "/settings#targets", cta: t("onboard.s1Cta") },
    { done: done[1], title: t("onboard.s2"), text: t("onboard.s2Text"), to: `/add?meal=${guessMealByHour()}`, cta: t("onboard.s2Cta") },
    { done: done[2], title: t("onboard.s3"), text: t("onboard.s3Text"), to: null, cta: null },
  ];
  return <OnboardingCard steps={steps} onDismiss={onDismiss} />;
}

function OnboardingCard({ steps, onDismiss }) {
  const { t } = useT();
  // remember which steps were already done when the card mounted, so only a
  // step completed during this visit plays the check animation
  const [doneAtMount] = useState(() => steps.map((s) => s.done));
  const allDone = steps.every((s) => s.done);
  const finishedOnLoad = doneAtMount.every(Boolean);

  // finished: retire the card for good. If the last step was completed just
  // now, let "You're all set" and the final tick show for a moment first.
  useEffect(() => {
    if (!allDone) return;
    if (finishedOnLoad) {
      onDismiss();
      return;
    }
    const id = setTimeout(onDismiss, 2600);
    return () => clearTimeout(id);
  }, [allDone, finishedOnLoad, onDismiss]);

  if (allDone && finishedOnLoad) return null;
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section className="card onboarding span-12" aria-labelledby="onboard-title">
      <div className="card-head">
        <div className="stack-sm">
          <h2 id="onboard-title">{t("onboard.title")}</h2>
          <p className={`small ${allDone ? "c-accent strong" : "muted"}`} role="status">
            {allDone ? t("onboard.allSet") : t("onboard.subtitle", { done: doneCount, total: steps.length })}
          </p>
        </div>
        <button type="button" className="btn ghost sm" onClick={onDismiss}>
          {t("onboard.dismiss")}
        </button>
      </div>
      <ol className="onboard-steps">
        {steps.map((s, i) => (
          <li key={i} className={`onboard-step${s.done ? " done" : ""}${s.done && !doneAtMount[i] ? " just-done" : ""}`}>
            <span className="onboard-check" aria-hidden="true">
              {s.done ? <Icon name="check" size={16} strokeWidth={2.5} /> : i + 1}
            </span>
            <div className="grow">
              <strong>{s.title}</strong>
              <p className="muted small">{s.text}</p>
            </div>
            {!s.done && s.to && (
              <Link to={s.to} className="btn sm">
                {s.cta}
              </Link>
            )}
            {s.done && <span className="sr-only">{t("onboard.completed")}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function buildInsights(t, day, water, streak, quiet) {
  const out = [];
  const h = new Date().getHours();
  const { totals, goals } = day;
  const count = day.meals.reduce((n, m) => n + m.entries.length, 0);

  if (streak >= 3) out.push({ icon: "trophy", tone: "gold", text: t("insight.streak", { n: streak }) });
  if (count === 0) {
    out.push({ icon: "utensils", tone: "", text: t("insight.empty") });
  } else if (quiet) {
    // no remarks about amounts for people who chose not to see them
    return out.length ? out : [{ icon: "checkCircle", tone: "accent", text: t("insight.logged") }];
  } else if (totals.kcal > goals.kcal) {
    out.push({ icon: "alert", tone: "warning", text: t("insight.over", { n: Math.round(totals.kcal - goals.kcal).toLocaleString() }) });
  } else {
    const pPct = goals.protein ? totals.protein / goals.protein : 1;
    if (pPct >= 1) out.push({ icon: "checkCircle", tone: "accent", text: t("insight.proteinHit") });
    else if (h >= 15 && pPct < 0.6)
      out.push({ icon: "lightbulb", tone: "", text: t("insight.proteinLow", { n: Math.round(goals.protein - totals.protein) }) });
    const left = goals.kcal - totals.kcal;
    if (h >= 19 && left > goals.kcal * 0.35)
      out.push({ icon: "lightbulb", tone: "", text: t("insight.underEating", { n: Math.round(left).toLocaleString() }) });
  }
  if (water && water.goal_ml && h >= 14 && water.ml < water.goal_ml * 0.5)
    out.push({ icon: "droplet", tone: "water", text: t("insight.water", { n: Math.round(water.goal_ml - water.ml).toLocaleString() }) });
  if (out.length === 0) out.push({ icon: "checkCircle", tone: "accent", text: t("insight.onTrack") });
  return out.slice(0, 3);
}

export default function Dashboard() {
  const { t } = useT();
  const { profile } = useAuth();
  const prefs = usePrefs();
  const navigate = useNavigate();
  const today = todayISO();
  const { data: day, error, reload } = useDay(today);
  const { data: week } = useRange(7);
  const { data: water, setData: setWater } = useWater(today);
  const [suggesting, setSuggesting] = useState(false);
  const [onboardDismissed, setOnboardDismissed] = useState(() => {
    try {
      return localStorage.getItem(ONBOARD_KEY) === "1";
    } catch {
      return false;
    }
  });

  const streak = useMemo(() => (week ? computeStreak(week.filter((d) => !d.empty).map((d) => d.date)) : 0), [week]);
  const recent = useMemo(() => {
    if (!day) return [];
    return day.meals
      .flatMap((m) => m.entries)
      .sort((a, b) => b.id - a.id)
      .slice(0, 4);
  }, [day]);

  const hasLoggedEver = (week && week.some((d) => !d.empty)) || recent.length > 0;
  const name = profile?.display_name?.trim();
  const meal = guessMealByHour();

  const dismissOnboarding = useCallback(() => {
    try {
      localStorage.setItem(ONBOARD_KEY, "1");
    } catch {
      /* storage blocked */
    }
    setOnboardDismissed(true);
  }, []);

  const weekAvg = week
    ? Math.round(week.filter((d) => !d.empty).reduce((s, d) => s + d.kcal, 0) / Math.max(1, week.filter((d) => !d.empty).length))
    : 0;

  return (
    <>
      <PageHeader
        title={name ? t(greetingKey(), { name }) : t(`${greetingKey()}Anon`)}
        subtitle={longToday()}
        actions={
          <>
            <button type="button" className="btn hide-mobile" onClick={() => setSuggesting(true)}>
              <Icon name="sparkles" size={16} />
              {t("dash.suggest")}
            </button>
            <button type="button" className="btn primary hide-mobile" onClick={() => navigate(`/add?meal=${meal}`)}>
              <Icon name="plus" size={16} />
              {t("home.logFood")}
            </button>
          </>
        }
      />

      {error && <ErrorBox message={error} onRetry={() => reload()} retryLabel={t("common.retry")} />}

      <div className="grid">
        {/* holds the place while loading, so the cards below do not jump */}
        {!onboardDismissed && !(day && week && water) && <div className="skeleton span-12 onboarding-wait" aria-hidden="true" />}
        {!onboardDismissed && day && week && water && (
          <Onboarding profile={profile} hasLogged={hasLoggedEver} hasWater={(water?.ml || 0) > 0} onDismiss={dismissOnboarding} />
        )}

        <section className="card span-8 today-card" aria-labelledby="today-title">
          <div className="card-head">
            <h2 id="today-title">{t("home.today")}</h2>
            <Link to="/nutrition" className="card-link">
              {t("home.nutritionDetails")}
              <Icon name="chevronRight" size={16} />
            </Link>
          </div>
          {day ? <CalorieOverview totals={day.totals} goals={day.goals} /> : <OverviewSkeleton />}
        </section>

        <div className="span-4 col-stack">
          <WaterCard date={today} onChange={(ml) => setWater((w) => ({ ...(w || {}), ml }))} />

          <section className="card quicklog" aria-labelledby="quicklog-title">
            <div className="card-head">
              <h2 id="quicklog-title">{t("home.quickLog")}</h2>
            </div>
            <div className="quicklog-grid">
              <Link to={`/add?meal=${meal}`} className="quicklog-btn">
                <Icon name="search" size={20} />
                <span>{t("home.searchFood")}</span>
              </Link>
              <Link to={`/scan?meal=${meal}`} className="quicklog-btn">
                <Icon name="scan" size={20} />
                <span>{t("dash.scan")}</span>
              </Link>
              <Link to={`/photo?meal=${meal}`} className="quicklog-btn">
                <Icon name="camera" size={20} />
                <span>{t("dash.photo")}</span>
              </Link>
              <Link to={`/manual?meal=${meal}`} className="quicklog-btn">
                <Icon name="pencil" size={20} />
                <span>{t("dash.manual")}</span>
              </Link>
            </div>
          </section>
        </div>

        <section className="card flush span-8 dash-meals" aria-labelledby="meals-title">
          <div className="card-head padded">
            <h2 id="meals-title">{t("home.meals")}</h2>
            <Link to="/diary" className="card-link">
              {t("home.openDiary")}
              <Icon name="chevronRight" size={16} />
            </Link>
          </div>
          <ul className="meal-summary">
            {MEAL_TYPES.map((m) => {
              const data = day?.meals.find((x) => x.meal_type === m);
              const n = data?.entries.length || 0;
              return (
                <li key={m}>
                  <Link to={`/diary#meal-${m}`} className="meal-summary-main">
                    <span className="meal-summary-name">{t(`meals.${m}`)}</span>
                    <span className="small muted">
                      {n === 0
                        ? t("meal.nothingYet")
                        : data.entries
                            .slice(0, 3)
                            .map((e) => e.name)
                            .join(", ") + (n > 3 ? ` +${n - 3}` : "")}
                    </span>
                  </Link>
                  <span className="meal-summary-kcal num">
                    {n > 0 ? Math.round(data.totals.kcal).toLocaleString() : "—"}
                    {n > 0 && <span className="unit"> kcal</span>}
                  </span>
                  <Link
                    to={`/add?meal=${m}`}
                    className="icon-btn outlined"
                    aria-label={t("meal.addTo", { meal: t(`meals.${m}`) })}
                    title={t("meal.addTo", { meal: t(`meals.${m}`) })}
                  >
                    <Icon name="plus" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card span-4" aria-labelledby="insights-title">
          <div className="card-head">
            <h2 id="insights-title">{t("home.insights")}</h2>
          </div>
          {day ? (
            <ul className="insights">
              {buildInsights(t, day, water, streak, prefs.hide_calories || prefs.hide_targets).map((x, i) => (
                <li key={i} className={`insight ${x.tone}`}>
                  <span className="insight-icon" aria-hidden="true">
                    <Icon name={x.icon} size={16} />
                  </span>
                  <span>{x.text}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="skeleton" style={{ height: 96 }} />
          )}
          <button type="button" className="btn block show-mobile-only" onClick={() => setSuggesting(true)}>
            <Icon name="sparkles" size={16} />
            {t("dash.suggest")}
          </button>
        </section>

        <section className="card span-8 kcal-info" aria-labelledby="week-title">
          <div className="card-head">
            <div className="stack-sm">
              <h2 id="week-title">{t("home.week")}</h2>
              {week && <p className="muted small num kcal-info">{t("home.weekAvg", { n: weekAvg.toLocaleString() })}</p>}
            </div>
            <Link to="/trends" className="card-link">
              {t("home.allProgress")}
              <Icon name="chevronRight" size={16} />
            </Link>
          </div>
          {week ? (
            week.every((d) => d.empty) ? (
              <EmptyState icon="barChart" text={t("home.weekEmpty")} />
            ) : (
              <BarChart
                points={week.map((d) => ({ date: d.date, value: d.kcal }))}
                goal={prefs.hide_targets ? 0 : day?.goals.kcal || profile?.kcal_goal}
                label={t("home.week")}
              />
            )
          ) : (
            <div className="skeleton" style={{ height: 180 }} />
          )}
        </section>

        <section className="card flush span-4" aria-labelledby="recent-title">
          <div className="card-head padded">
            <h2 id="recent-title">{t("home.recent")}</h2>
          </div>
          {recent.length === 0 ? (
            <EmptyState
              icon="clock"
              text={t("home.recentEmpty")}
              action={
                <Link to={`/add?meal=${meal}`} className="btn sm">
                  {t("home.logFood")}
                </Link>
              }
            />
          ) : (
            <ul className="list">
              {recent.map((e) => (
                <li key={e.id} className="list-item static">
                  <div className="list-item-main">
                    <span className="list-item-title">{e.name}</span>
                    <span className="list-item-sub">
                      {t(`meals.${e.meal_type}`)} · {e.grams} g
                    </span>
                  </div>
                  <div className="list-item-side kcal-info">
                    <strong>{Math.round(e.kcal)}</strong>
                    <span className="xs muted">kcal</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {suggesting && <SuggestDialog date={today} onClose={() => setSuggesting(false)} />}
    </>
  );
}
