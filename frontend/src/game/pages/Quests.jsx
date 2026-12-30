import { useAuth } from "../../AuthContext";
import { useT } from "../../i18n";
import Banner from "../components/Banner";
import Milestones from "../components/Milestones";
import QuestList from "../components/QuestList";
import { GameGate } from "../components/bits";

export default function Quests() {
  const { t } = useT();
  const { profile } = useAuth();
  const off = profile?.prefs?.quests === false;
  return (
    <GameGate><div className="gpage">
      <Banner icon="quests" tone="yellow" title={t("q.title")} subtitle={t("q.sub")} />
      {off ? <p className="card">{t("q.off")}</p> : <div className="two">
        <section className="card"><h2>{t("q.daily")}</h2><QuestList period="daily" /></section>
        <section className="card"><h2>{t("q.weekly")}</h2><QuestList period="weekly" /></section>
      </div>}
      <Milestones />
    </div></GameGate>
  );
}
