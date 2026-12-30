import { useT } from "../../i18n";
import * as gameApi from "../api";
import GameIcon from "../art/GameIcon";
import Banner from "../components/Banner";
import { GameGate } from "../components/bits";
import { useGame } from "../GameContext";

export default function Learn() {
  return <GameGate><Lessons /></GameGate>;
}
function Lessons() {
  const { t } = useT();
  const { catalog, tr, act } = useGame();
  return (
    <div className="gpage narrow">
      <Banner icon="lesson" tone="yellow" title={t("learn.title")} subtitle={t("learn.sub")} />
      <div className="stack">
        {catalog.lessons.map((l) => (
          <details key={l.id} className="card lesson" onToggle={(e) => e.currentTarget.open && act("lesson", () => gameApi.activity("read_label"))}>
            <summary><GameIcon name="lesson" size={30} /><b>{tr(l.title)}</b></summary><p>{tr(l.text)}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
