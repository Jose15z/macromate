import { useAuth } from "../../AuthContext";
import Icon from "../../components/Icon";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import GameIcon from "../art/GameIcon";
import { useGame } from "../GameContext";
import { Bar } from "./bits";

export default function QuestList({ period, compact = false }) {
  const { t } = useT();
  const { state, by, tr, act } = useGame();
  const { profile } = useAuth();
  if (profile?.prefs?.quests === false) return <p className="muted small">{t("q.off")}</p>;
  const rows = state.quests.map((q) => ({ ...q, info: by.quests[q.id] })).filter((q) => !period || q.info.period === period);
  return (
    <ul className={`quests${compact ? " compact" : ""}`}>
      {rows.map((q) => {
        const done = q.progress >= q.info.target;
        return (
          <li key={q.id} className={q.claimed ? "is-claimed" : done ? "is-done" : ""}>
            <div className="grow">
              <b>{tr(q.info.name)}</b>
              <div className="quest-line"><Bar value={q.progress} max={q.info.target} label={tr(q.info.name)} /><span className="num small">{q.progress}/{q.info.target}</span></div>
            </div>
            {q.claimed ? <span className="quest-ok"><Icon name="check" size={20} /><span className="sr-only">{t("q.claimed")}</span></span>
              : done ? <button type="button" className="btn sm primary" onClick={() => act(`quest:${q.id}`, () => gameApi.claimQuest(q.id))} aria-label={`${t("q.claim")}: ${tr(q.info.name)}`}>{t("q.claim")}</button>
                : <span className="quest-pay small"><GameIcon name="acorn" size={18} />{q.info.coins}</span>}
          </li>
        );
      })}
    </ul>
  );
}
