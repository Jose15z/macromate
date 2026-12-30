import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Modal from "../../components/ui/Modal";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Decoration from "../art/Decoration";
import { currentHour } from "../clock";
import Banner from "../components/Banner";
import { GameGate } from "../components/bits";
import { useGame } from "../GameContext";
import Scene from "../scene/Scene";
import { play } from "../sound";

export default function Decorate() {
  return <GameGate><Editor /></GameGate>;
}
function Editor() {
  const { t } = useT();
  const { state, by, tr, act, nameOf } = useGame();
  const [slot, setSlot] = useState(null);
  const placed = useMemo(() => state.placed.filter((p) => p.habitat === state.habitat), [state.placed, state.habitat]);
  const mine = Object.keys(state.decorations).filter((id) => { const h = by.decorations[id].habitat; return !h || h === state.habitat; });
  const team = useMemo(() => state.creatures.filter((c) => c.team_slot === 0), [state.creatures]);
  const labels = { pet: nameOf, slot: (n, item) => t("deco.slot", { n: n + 1, item: item ? tr(by.decorations[item].name) : t("deco.empty") }) };
  async function put(item) {
    const s = slot;
    setSlot(null);
    if (await act("decor", () => gameApi.decorate(s, item))) play("tap");
  }
  return (
    <div className="gpage">
      <Banner icon="decorate" tone="grass" title={t("deco.title")} subtitle={t("deco.sub")}><Link to="/shop" className="btn">{t("camp.shop")}</Link><Link to="/" className="btn primary">{t("deco.done")}</Link></Banner>
      <div className="deco-stage"><Scene habitat={state.habitat} hour={currentHour()} weather="cloudy" team={team} placed={placed} labels={labels} editing onSlot={setSlot} /></div>
      {slot !== null && (
        <Modal title={t("deco.pick")} onClose={() => setSlot(null)}>
          {mine.length === 0 && <div className="stack center"><p>{t("deco.none")}</p><Link to="/shop" className="btn primary">{t("camp.shop")}</Link></div>}
          <div className="deco-pick">
            {mine.map((id) => <button key={id} type="button" onClick={() => put(id)}><span className="is-still"><Decoration id={id} size={84} /></span><span>{tr(by.decorations[id].name)}</span>{placed.some((p) => p.item === id) && <span className="tag">{t("deco.used")}</span>}</button>)}
          </div>
          {placed.some((p) => p.slot === slot) && <button type="button" className="btn block" onClick={() => put(null)}>{t("deco.clear")}</button>}
        </Modal>
      )}
    </div>
  );
}
