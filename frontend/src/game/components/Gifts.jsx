import { useToast } from "../../components/ui/Feedback";
import Icon from "../../components/Icon";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import GameIcon from "../art/GameIcon";
import { useGame } from "../GameContext";
import { play } from "../sound";

const fmt = (n) => n.toLocaleString();

/** A row of gifts along a goal, and one button for everything that is ready. */
export default function Gifts({ gifts, late = [], names }) {
  const { t } = useT();
  const { state } = useGame();
  return (
    <section className="card gifts"><h2>{t("gift.title")}</h2>
      {late.length > 0 && <p className="note mint">{t("gift.late")}</p>}
      <ol>
        {gifts.map((g, i) => (
          <li key={g.key} className={g.claimed ? "is-claimed" : g.reached ? "is-ready" : ""}>
            <GameIcon name="gift" size={40} />
            {names && <b>{names[i]}</b>}
            <span className="small num">{t("gift.at", { n: fmt(g.need) })}</span>
            <span className="gift-pay num">{g.claimed ? <><Icon name="check" size={16} />{t("gift.done")}</> : <><GameIcon name="acorn" size={18} />{g.coins}<span className="sr-only">{g.reached ? t("gift.ready") : ""}</span></>}</span>
          </li>
        ))}
      </ol>
      <CollectAll key={state.day} />
    </section>
  );
}

const waiting = (state) => [...state.week.late, ...state.week.gifts, ...state.album.gifts].filter((g) => g.reached && !g.claimed);

function CollectAll() {
  const { t } = useT();
  const { state, act } = useGame();
  const toast = useToast();
  const coins = waiting(state).reduce((n, g) => n + g.coins, 0);
  if (!coins) return null;
  return (
    <button type="button" className="btn primary" onClick={async () => {
      const r = await act("gifts", gameApi.collectGifts, { quiet: true });
      if (r?.coins) { play("coin"); toast(t("gift.got", { n: r.coins })); }
    }}>{t("gift.collect", { n: coins })}</button>
  );
}
