import { Link } from "react-router-dom";
import { useT } from "../../i18n";
import Creature from "../art/Creature";
import Dish from "../art/Dish";
import GameIcon from "../art/GameIcon";
import Ingredient from "../art/Ingredient";
import Gifts from "../components/Gifts";
import { Bar, GameGate } from "../components/bits";
import { useGame } from "../GameContext";

export default function Week() {
  return <GameGate><WeekPage /></GameGate>;
}

function WeekPage() {
  const { t, lang } = useT();
  const { state, catalog, by, tr, nameOf } = useGame();
  const { energy, days, gifts, late, request, start } = state.week;
  const friend = state.creatures.find((c) => c.id === state.companion);
  const name = nameOf(friend);
  const rank = gifts.filter((g) => g.reached).length;
  const next = gifts[rank];
  const loves = by.creatures[friend.form].loves;
  const [y, m, d] = start.split("-").map(Number);
  const weekday = (i, style) => new Date(y, m - 1, d + i).toLocaleDateString(lang, { weekday: style });

  return (
    <div className="gpage">
      <header className="week-top">
        <div className="week-friend"><Creature form={friend.look || friend.form} aurora={friend.aurora} accessory={friend.accessory} pose="sitting" size={190} /></div>
        <div className="week-info">
          <h1>{t("week.title")}</h1>
          <p className="week-number"><span>{t("week.energy")}</span><b className="num">{energy.toLocaleString()}</b></p>
          <p className="week-rank"><GameIcon name="flame" size={26} />{t(`week.rank${rank}`)}</p>
          <Bar tone="fire" value={next ? energy : 1} max={next ? next.need : 1} label={t("week.energy")} />
          <p>{next ? t("week.next", { n: (next.need - energy).toLocaleString(), rank: t(`week.rank${rank + 1}`) }) : t("week.top")}</p>
          <ol className="week-days">
            {days.map((n, i) => <li key={i} className={n > 0 ? "on" : ""}><span aria-hidden="true">{weekday(i, "narrow")}</span><span className="sr-only">{n > 0 ? t("week.day", { day: weekday(i, "long"), n }) : t("week.quiet", { day: weekday(i, "long") })}</span></li>)}
          </ol>
        </div>
      </header>
      <p className="muted">{t("week.sub")} {t("week.how")}</p>
      <Gifts gifts={gifts} late={late} names={gifts.map((_, i) => t(`week.rank${i + 1}`))} />
      <div className="two">
        <section className="card stack"><h2>{t("week.request")}</h2>
          <div className="week-dishes">{catalog.recipes.filter((r) => r.course === request).map((r) => <Dish key={r.id} id={r.id} size={72} />)}</div>
          <p>{t("week.requestText", { name, course: t(`course.${request}`) })}</p>
          <p className="week-loves"><Ingredient id={loves} size={34} />{t("week.loves", { name, item: tr(by.ingredients[loves].name).toLowerCase() })}</p>
          <div><Link to="/kitchen" className="btn">{t("week.toKitchen")}</Link></div>
        </section>
        <section className="card stack"><h2>{t("week.food")}</h2>
          <GameIcon name="report" size={64} /><p>{t("week.foodText")}</p>
          <div><Link to="/trends" className="btn">{t("week.toReport")}</Link></div>
        </section>
      </div>
    </div>
  );
}
