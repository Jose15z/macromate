import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import * as api from "../api";
import { useAuth } from "../AuthContext";
import Loading from "../components/Loading";
import { ErrorBox, PageHeader } from "../components/ui/Basics";
import { useT } from "../i18n";

function Numbers({ title, items }) {
  return (
    <section className="card stack">
      <h2>{title}</h2>
      <dl className="nutri-grid">
        {items.map(([label, value]) => (
          <div key={label} className="nutri-cell"><dt className="nutri-name">{label}</dt><dd><strong className="num">{value.toLocaleString()}</strong></dd></div>
        ))}
      </dl>
    </section>
  );
}

/* Service totals for the owner. The server decides who that is. */
export default function Insights() {
  const { user } = useAuth();
  const { t } = useT();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const allowed = Boolean(user?.is_owner);

  useEffect(() => {
    if (allowed) api.getInsights().then(setData).catch((err) => setError(err.message));
  }, [allowed]);

  if (!allowed) return <Navigate to="/settings" replace />;
  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;
  const few = data.came_back.some((r) => r.people > 0 && r.people < 20);
  return (
    <div className="narrow stack insights">
      <PageHeader title={t("own.title")} subtitle={t("own.text")} />
      <Numbers title={t("own.week")} items={[
        [t("own.opened"), data.opened_week], [t("own.logged"), data.logged_week],
        [t("own.camp"), data.camp_week], [t("own.new"), data.new_week],
        [t("own.accounts"), data.accounts], [t("own.deleted"), data.deleted],
      ]} />
      <section className="card stack">
        <h2>{t("own.back")}</h2>
        <p className="muted small">{t("own.backHint")}</p>
        <dl className="insight-rows">
          {data.came_back.map((r) => (
            <div key={r.name}>
              <dt>{t("own.days", { a: r.from_day, b: r.to_day })}</dt>
              <dd className="num">{r.people ? t("own.backOf", { back: r.back, people: r.people, pct: Math.round((r.back / r.people) * 100) }) : t("own.noData")}</dd>
            </div>
          ))}
        </dl>
        {few && <p className="note small">{t("own.few")}</p>}
      </section>
      <Numbers title={`${t("own.how")} · ${t("own.week").toLowerCase()}`} items={[
        [t("own.photo"), data.foods_week.photo], [t("own.packaged"), data.foods_week.packaged], [t("own.manual"), data.foods_week.manual],
      ]} />
      <section className="card stack">
        <h2>{t("own.ai")}</h2>
        <p>{t("own.aiToday", { n: data.ai.today, limit: data.ai.limit })}</p>
        <p className="muted small">{t("own.aiWeek", { n: data.ai.week })}</p>
      </section>
      <section className="card stack">
        <h2>{t("own.errors")}</h2>
        {data.errors.length === 0 ? <p className="muted">{t("own.noErrors")}</p> : (
          <ul className="insight-errors">
            {data.errors.map((e) => (
              <li key={`${e.source}${e.kind}${e.place}`}>
                <strong>{e.kind}</strong>
                <code className="small">{e.place}</code>
                <span className="muted small">{t("own.errorMeta", { source: e.source, n: e.n, when: e.last_at.replace("T", " ").slice(0, 16) })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
