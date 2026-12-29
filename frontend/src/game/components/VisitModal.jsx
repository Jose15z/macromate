import { useState } from "react";
import { Link } from "react-router-dom";
import Modal from "../../components/ui/Modal";
import ModalCancel from "../../components/ui/ModalCancel";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Creature from "../art/Creature";
import { useGame } from "../GameContext";
import { play } from "../sound";
import { ItemList } from "./bits";

/* Meeting a visitor: silhouette first, then who it is and what it brought. */
export default function VisitModal({ visitor, onClose }) {
  const { t } = useT();
  const { act, by, tr } = useGame();
  const [met, setMet] = useState(null);
  const [busy, setBusy] = useState(false);
  const species = by.creatures[visitor.creature];
  const pose = by.behaviors[visitor.behavior]?.pose || "idle";

  async function hello() {
    setBusy(true);
    const result = await act("greet", () => gameApi.greet(visitor.key), { quiet: true });
    setBusy(false);
    if (!result) return onClose();
    play("reveal");
    setMet(result);
  }
  const hidden = !met && visitor.is_new;
  return (
    <Modal
      title={met ? (met.new_aurora ? t("camp.auroraFound") : met.is_new ? t("camp.newFriend") : t("camp.hello")) : hidden ? t("camp.who") : t("camp.isHere", { name: species.name })}
      onClose={onClose}
      actions={met
        ? <><Link to={`/collection/${visitor.creature}`} className="btn">{t("camp.seeEntry")}</Link><ModalCancel className="btn primary">{t("g.continue")}</ModalCancel></>
        : <button type="button" className="btn primary lg block" onClick={hello} disabled={busy} data-autofocus>{t("camp.greet")}</button>}
    >
      <div className={`reveal${met ? " is-open" : ""}`}>
        <div className="reveal-rays" aria-hidden="true" />
        <Creature key={met ? "met" : "hidden"} form={visitor.creature} aurora={met ? met.aurora : !hidden && visitor.aurora} silhouette={hidden} pose={met ? "happy" : pose} size={210} />
      </div>
      <div aria-live="polite" className="center stack-sm">
        {met && <>
          <h3>{species.name}</h3>
          <p>{t(met.is_new ? "camp.meetText" : "camp.knownText", { name: species.name })}</p>
          <p className="muted small">{t("camp.saw", { behavior: tr(by.behaviors[met.behavior].name) })}</p>
          <p className="small"><b>{t("camp.gift")}</b> · +{met.xp} XP · {t("g.plusCoins", { n: met.coins })}</p>
          <ItemList items={met.items} />
        </>}
      </div>
    </Modal>
  );
}
