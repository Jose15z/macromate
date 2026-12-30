import { Link } from "react-router-dom";
import { PageHeader } from "../../components/ui/Basics";
import { useT } from "../../i18n";
import GameIcon from "../art/GameIcon";
import { useGame } from "../GameContext";

const FOOD = [["today", "/today", "menu.today"], ["report", "/trends", "menu.report"], ["recipes", "/recipes", "menu.recipes"], ["log", "/nutrition", "menu.nutrition"]];
const CAMP = [["flame", "/week", "menu.week"], ["album", "/album", "menu.album"], ["kitchen", "/kitchen", "nav.kitchen"], ["quests", "/quests", "camp.quests"], ["team", "/team", "camp.team"], ["travel", "/travel", "camp.travel"], ["shop", "/shop", "camp.shop"], ["decorate", "/decorate", "camp.decorate"], ["play", "/games", "camp.play"], ["lesson", "/learn", "menu.learn"]];

export default function Menu() {
  const { t } = useT();
  const { enabled } = useGame();
  const group = (title, rows) => (
    <section aria-label={t(title)}><h2>{t(title)}</h2>
      <div className="menu-grid">{rows.map(([icon, to, label]) => <Link key={to} to={to} className="menu-item"><GameIcon name={icon} size={42} /><span>{t(label)}</span></Link>)}</div>
    </section>
  );
  return (
    <div className="gpage">
      <PageHeader title={t("menu.title")} />
      {group("menu.food", FOOD)}
      {enabled && group("menu.camp", CAMP)}
      {group("menu.you", [enabled && ["trophy", "/profile", "menu.profile"], ["settings", "/settings", "menu.settings"]].filter(Boolean))}
    </div>
  );
}
