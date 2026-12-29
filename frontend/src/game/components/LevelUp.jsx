import Modal from "../../components/ui/Modal";
import ModalCancel from "../../components/ui/ModalCancel";
import { useT } from "../../i18n";
import Creature from "../art/Creature";

export default function LevelUp({ level, onClose }) {
  const { t } = useT();
  return (
    <Modal title={t("camp.levelUp", { n: level })} onClose={onClose} actions={<ModalCancel className="btn primary">{t("g.continue")}</ModalCancel>}>
      <div className="reveal"><div className="reveal-rays" aria-hidden="true" /><Creature form="chiguilo" pose="celebrating" size={190} /></div>
      <p className="muted center">{t("camp.levelUpText")}</p>
    </Modal>
  );
}
