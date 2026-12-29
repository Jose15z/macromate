import { useEffect, useRef, useState } from "react";
import { useT } from "../../i18n";
import Ingredient from "../art/Ingredient";
import { useGame } from "../GameContext";
import { play } from "../sound";
import { dealPairs, matchScore } from "./logic";

const KINDS = ["carrot", "tomato", "corn", "mushroom", "strawberry", "potato"];

export default function GardenMatch({ onEnd }) {
  const { t } = useT();
  const { by, tr } = useGame();
  const [cards] = useState(() => dealPairs(KINDS));
  const [open, setOpen] = useState([]);
  const [found, setFound] = useState([]);
  const turns = useRef(0);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  function flip(card) {
    if (open.length === 2 || open.includes(card.id) || found.includes(card.kind)) return;
    const now = [...open, card.id];
    setOpen(now);
    play("tap");
    if (now.length < 2) return;
    turns.current += 1;
    const [a, b] = now.map((id) => cards.find((c) => c.id === id).kind);
    timer.current = setTimeout(() => {
      setOpen([]);
      if (a !== b) return;
      const all = [...found, a];
      setFound(all);
      play("pet");
      if (all.length === KINDS.length) onEnd(matchScore(all.length, turns.current));
    }, a === b ? 380 : 950);
  }
  return (
    <div className="mg">
      <p className="mg-hud" role="status"><b>{t("mg.pairs", { a: found.length, b: KINDS.length })}</b></p>
      <div className="mg-cards">
        {cards.map((c, i) => {
          const up = open.includes(c.id) || found.includes(c.kind);
          return <button key={c.id} type="button" className={`mg-card${up ? " is-up" : ""}${found.includes(c.kind) ? " is-found" : ""}`} onClick={() => flip(c)} aria-label={up ? tr(by.ingredients[c.kind].name) : t("mg.card", { n: i + 1 })}>{up && <Ingredient id={c.kind} size={54} />}</button>;
        })}
      </div>
    </div>
  );
}
