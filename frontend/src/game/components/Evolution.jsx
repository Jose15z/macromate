import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal";
import { useT } from "../../i18n";
import Creature from "../art/Creature";
import { useGame } from "../GameContext";
import { play } from "../sound";
import { useMotion } from "../useMotion";

/* The growth moment: gather light, blend silhouettes, reveal. Can be
   skipped at any time; with reduced motion it goes straight to the end. */
export default function Evolution({ from, to, aurora, name, onClose }) {
  const { t } = useT();
  const { by } = useGame();
  const { reduced } = useMotion();
  const [done, setDone] = useState(reduced);
  useEffect(() => {
    if (done) return void play("reveal");
    const id = setTimeout(() => setDone(true), 3600);
    return () => clearTimeout(id);
  }, [done]);
  return (
    <Modal title={done ? t("evo.done", { from: name, to: by.creatures[to].name }) : t("evo.title", { name })} onClose={onClose}
      actions={done ? <button type="button" className="btn primary" onClick={onClose} data-autofocus>{t("g.continue")}</button> : <button type="button" className="btn" onClick={() => setDone(true)}>{t("evo.skip")}</button>}>
      <div className={`reveal evo${done ? " is-open" : ""}`}>
        <div className="reveal-rays" aria-hidden="true" />
        {done ? <Creature form={to} aurora={aurora} pose="celebrating" size={220} title={by.creatures[to].name} />
          : <><span className="evo-from"><Creature form={from} aurora={aurora} pose="evolving" size={200} /></span><span className="evo-to"><Creature form={to} pose="evolving" size={210} silhouette /></span></>}
      </div>
      {done && <p className="muted center">{t("evo.keep")}</p>}
    </Modal>
  );
}
