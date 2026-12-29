import { Link } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { PageHeader } from "../../components/ui/Basics";
import { useT } from "../../i18n";
import Creature from "../art/Creature";
import GameIcon from "../art/GameIcon";
import Milestones from "../components/Milestones";
import { Coins, GameGate, LevelBar } from "../components/bits";
import { useGame } from "../GameContext";

export default function Profile() {
  return <GameGate><Me /></GameGate>;
}
function Me() {
  const { t, lang } = useT();
  const { profile } = useAuth();
  const { state, catalog, nameOf } = useGame();
  const best = [...state.creatures].sort((a, b) => b.friendship - a.friendship)[0];
  const since = state.creatures.map((c) => c.met_at).sort()[0];
  const n = (o) => Object.keys(o).length;
  const stats = [["collection", "me.friends", `${n(state.dex)}/${catalog.creatures.length}`], ["decorate", "me.auroras", n(state.auroras)], ["kitchen", "me.dishes", `${n(state.recipes)}/${catalog.recipes.length}`], ["travel", "me.places", `${state.habitats.filter((h) => h.visited).length}/${catalog.habitats.length}`], ["camp", "me.behaviors", n(state.behaviors)]];
  return (
    <div className="gpage">
      <PageHeader title={profile?.display_name || t("me.title")} subtitle={t("me.since", { date: new Date(since).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }) })} actions={<Link to="/settings" className="btn">{t("menu.settings")}</Link>} />
      <section className="card me-top">
        <Link to={`/collection/${best.form}`} className="center"><Creature form={best.look || best.form} aurora={best.aurora} accessory={best.accessory} size={150} /><span className="small muted">{t("me.best")}</span><br /><b>{nameOf(best)}</b></Link>
        <div className="stack grow"><h2>{t("g.level", { n: state.level })}</h2><LevelBar /><p className="small muted num">{t("g.xpTo", { a: state.xp - state.level_floor, b: state.level_next - state.level_floor })}</p><Coins n={state.coins} size={26} /></div>
      </section>
      <ul className="stats">{stats.map(([icon, k, v]) => <li key={k}><GameIcon name={icon} size={34} /><b className="num">{v}</b><span className="small">{t(k)}</span></li>)}</ul>
      <Milestones />
    </div>
  );
}
