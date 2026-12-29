import { useT } from "../../i18n";
import GameIcon from "../art/GameIcon";
import { useGame } from "../GameContext";

export default function Milestones() {
  const { t } = useT();
  const { state, by, tr } = useGame();
  return (
    <section aria-labelledby="milestones"><h2 id="milestones">{t("me.milestones")}</h2>
      <ul className="milestones">
        {state.achievements.map((a) => <li key={a.id} className={a.done ? "on" : ""}><GameIcon name="trophy" size={36} /><b>{tr(by.achievements[a.id].name)}</b><span className="small num">{a.progress}/{by.achievements[a.id].target}</span></li>)}
      </ul>
    </section>
  );
}
