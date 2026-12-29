import { useEffect, useState } from "react";
import { useT } from "../../i18n";
import Ingredient from "../art/Ingredient";
import { useGame } from "../GameContext";
import { Kitchen } from "../scene/Habitats";
import { play } from "../sound";
import { nextOrder } from "./logic";

const KINDS = ["carrot", "tomato", "corn", "mushroom"];
const LAST_ROUND = 7;

/* Remember the order. The ingredient on show is also named in text, so it
   does not depend on colour, sound or fast eyes. */
export default function CampCooking({ onEnd }) {
  const { t } = useT();
  const { by, tr } = useGame();
  const [order, setOrder] = useState(() => nextOrder(nextOrder([], KINDS), KINDS));
  const [showing, setShowing] = useState(0); // index on show, or -1 = player's turn
  const [at, setAt] = useState(0);
  const [gap, setGap] = useState(false);

  useEffect(() => {
    if (showing < 0) return;
    const id = setTimeout(() => {
      if (!gap) return setGap(true);
      setGap(false);
      setShowing(showing + 1 < order.length ? showing + 1 : -1);
    }, gap ? 220 : 850);
    return () => clearTimeout(id);
  }, [showing, gap, order]);

  function add(kind) {
    if (showing >= 0) return;
    if (order[at] !== kind) {
      play("miss");
      return onEnd(order.length - 1);
    }
    play("tap");
    if (at + 1 < order.length) return setAt(at + 1);
    if (order.length >= LAST_ROUND) return onEnd(order.length);
    setAt(0);
    setOrder(nextOrder(order, KINDS));
    setShowing(0);
  }
  const current = showing >= 0 && !gap ? order[showing] : null;
  return (
    <div className="mg">
      <p className="mg-hud"><b>{t("mg.round", { n: order.length - 1 })}</b><span role="status">{showing >= 0 ? t("mg.watch") : t("mg.yourTurn")}</span></p>
      <div className="mg-pot"><svg viewBox="-90 -130 180 150" aria-hidden="true"><Kitchen x={0} y={0} /></svg>
        <span className="mg-show" aria-live="assertive">{current && <><Ingredient id={current} size={76} /><b>{tr(by.ingredients[current].name)}</b></>}</span></div>
      <div className="mg-choices">{KINDS.map((k) => <button key={k} type="button" className="mg-choice" onClick={() => add(k)} disabled={showing >= 0}><Ingredient id={k} size={48} /><span>{tr(by.ingredients[k].name)}</span></button>)}</div>
    </div>
  );
}
