import { Link, useSearchParams } from "react-router-dom";
import DateNav from "../components/DateNav";
import Icon from "../components/Icon";
import { EmptyState, ErrorBox, PageHeader } from "../components/ui/Basics";
import { Donut, LineChart } from "../components/ui/Charts";
import InfoTip from "../components/ui/InfoTip";
import MacroRow from "../components/ui/MacroRow";
import { useDay, useRange } from "../hooks";
import { usePrefs } from "../AuthContext";
import { useT } from "../i18n";
import { MEAL_TYPES, todayISO } from "../utils";

const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 };
const MACROS = ["protein", "carbs", "fat"];
const COLOR = { protein: "var(--protein)", carbs: "var(--carbs)", fat: "var(--fat)" };
const r1 = (n) => Math.round(n * 10) / 10;

function energySplit(obj) {
  const kcal = MACROS.map((m) => (obj[m] || 0) * KCAL_PER_G[m]);
  const total = kcal.reduce((a, b) => a + b, 0);
  return Object.fromEntries(MACROS.map((m, i) => [m, total > 0 ? Math.round((kcal[i] / total) * 100) : 0]));
}

export default function Nutrition() {
  const { t } = useT();
  const prefs = usePrefs();
  const [searchParams, setSearchParams] = useSearchParams();
  const date = searchParams.get("date") || todayISO();
  const { data: day, error, reload } = useDay(date);
  const { data: week } = useRange(7, date);

  const actual = day ? energySplit(day.totals) : null;
  const target = day ? energySplit(day.goals) : null;
  const hasFood = day && day.totals.kcal > 0;

  return (
    <>
      <PageHeader title={t("nutrition.title")} subtitle={t("nutrition.subtitle")} />
      <DateNav date={date} onChange={(d) => setSearchParams(d === todayISO() ? {} : { date: d })} />

      {error && <ErrorBox message={error} onRetry={() => reload()} retryLabel={t("common.retry")} />}

      <div className="grid">
        <section className="card span-5" aria-labelledby="split-title">
          <div className="card-head">
            <h2 id="split-title">
              {t("nutrition.split")}
              <InfoTip text={t("help.split")} />
            </h2>
          </div>
          {!day ? (
            <div className="skeleton" style={{ height: 220 }} />
          ) : !hasFood ? (
            <EmptyState
              icon="pie"
              title={t("nutrition.emptyTitle")}
              text={t("nutrition.emptyText")}
              action={
                <Link to={`/add?date=${date}`} className="btn primary sm">
                  {t("home.logFood")}
                </Link>
              }
            />
          ) : (
            <div className="split">
              <Donut
                size={168}
                stroke={20}
                label={t("nutrition.split")}
                segments={MACROS.map((m) => ({ label: t(`dash.${m}`), value: day.totals[m] * KCAL_PER_G[m], color: COLOR[m] }))}
              >
                <span className="overview-big num kcal-info" style={{ fontSize: "1.75rem" }}>
                  {Math.round(day.totals.kcal).toLocaleString()}
                </span>
                <span className="overview-big-label kcal-info">kcal</span>
              </Donut>
              <table className="split-table">
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">{t("nutrition.macro")}</span>
                    </th>
                    <th scope="col">{t("nutrition.actual")}</th>
                    <th scope="col">{t("nutrition.target")}</th>
                  </tr>
                </thead>
                <tbody>
                  {MACROS.map((m) => (
                    <tr key={m}>
                      <th scope="row">
                        <span className="dot" style={{ color: COLOR[m] }} aria-hidden="true" />
                        {t(`dash.${m}`)}
                      </th>
                      <td className="num strong">{actual[m]}%</td>
                      <td className="num muted">{target[m]}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card span-7" aria-labelledby="macros-title">
          <div className="card-head">
            <h2 id="macros-title">{t("nutrition.targets")}</h2>
            <Link to="/settings#targets" className="card-link">
              {t("nutrition.editTargets")}
              <Icon name="chevronRight" size={16} />
            </Link>
          </div>
          {day ? (
            <div className="stack">
              {!prefs.hide_calories && <MacroRow bare={prefs.hide_targets} name={t("product.calories")} color="var(--accent)" consumed={day.totals.kcal} goal={day.goals.kcal} unit="kcal" info={t("help.calorieGoal")} />}
              {MACROS.map((m) => (
                <MacroRow key={m} bare={prefs.hide_targets} name={t(`dash.${m}`)} color={COLOR[m]} consumed={day.totals[m]} goal={day.goals[m]} info={t(`help.${m}`)} />
              ))}
            </div>
          ) : (
            <div className="skeleton" style={{ height: 220 }} />
          )}
        </section>

        <section className="card flush span-7" aria-labelledby="bymeal-title">
          <div className="card-head padded">
            <h2 id="bymeal-title">{t("nutrition.byMeal")}</h2>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t("nutrition.meal")}</th>
                  <th scope="col" className="num kcal-info">kcal</th>
                  <th scope="col" className="num">
                    <span className="dot c-protein" aria-hidden="true" /> P
                  </th>
                  <th scope="col" className="num">
                    <span className="dot c-carbs" aria-hidden="true" /> C
                  </th>
                  <th scope="col" className="num">
                    <span className="dot c-fat" aria-hidden="true" /> F
                  </th>
                </tr>
              </thead>
              <tbody>
                {MEAL_TYPES.map((m) => {
                  const meal = day?.meals.find((x) => x.meal_type === m);
                  const tt = meal?.totals || {};
                  const empty = !meal || meal.entries.length === 0;
                  return (
                    <tr key={m} className={empty ? "is-empty" : ""}>
                      <th scope="row">{t(`meals.${m}`)}</th>
                      <td className="num kcal-info">{empty ? "—" : Math.round(tt.kcal).toLocaleString()}</td>
                      <td className="num">{empty ? "—" : r1(tt.protein)}</td>
                      <td className="num">{empty ? "—" : r1(tt.carbs)}</td>
                      <td className="num">{empty ? "—" : r1(tt.fat)}</td>
                    </tr>
                  );
                })}
              </tbody>
              {day && (
                <tfoot>
                  <tr>
                    <th scope="row">{t("nutrition.total")}</th>
                    <td className="num kcal-info">{Math.round(day.totals.kcal).toLocaleString()}</td>
                    <td className="num">{r1(day.totals.protein)}</td>
                    <td className="num">{r1(day.totals.carbs)}</td>
                    <td className="num">{r1(day.totals.fat)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>

        <section className="card span-5" aria-labelledby="protein-title">
          <div className="card-head">
            <h2 id="protein-title">{t("nutrition.proteinWeek")}</h2>
          </div>
          {week && day ? (
            week.filter((d) => !d.empty).length >= 2 ? (
              <LineChart
                points={week.map((d) => ({ date: d.date, value: d.empty ? null : d.protein }))}
                goal={prefs.hide_targets ? undefined : day.goals.protein}
                unit="g"
                color="var(--protein)"
                label={t("nutrition.proteinWeek")}
              />
            ) : (
              <EmptyState icon="trendingUp" text={t("chart.needTwo")} />
            )
          ) : (
            <div className="skeleton" style={{ height: 170 }} />
          )}
          <p className="muted small">{t("help.proteinWhy")}</p>
        </section>
      </div>
    </>
  );
}
