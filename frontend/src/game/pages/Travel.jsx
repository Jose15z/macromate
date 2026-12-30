import { useNavigate } from "react-router-dom";
import { useToast } from "../../components/ui/Feedback";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Ingredient from "../art/Ingredient";
import Banner from "../components/Banner";
import { GameGate } from "../components/bits";
import { useGame } from "../GameContext";
import { SCENES } from "../scene/Habitats";
import { play } from "../sound";

export default function Travel() {
  return <GameGate><MapPage /></GameGate>;
}
function MapPage() {
  const { t } = useT();
  const { catalog, state, by, tr, act } = useGame();
  const toast = useToast();
  const navigate = useNavigate();
  async function go(h) {
    const r = await act("travel", () => gameApi.travel(h.id), { quiet: true });
    if (!r) return;
    play(r.is_new ? "reveal" : "tap");
    toast(t(r.is_new ? "travel.found" : "travel.moved", { name: tr(h.name) }));
    navigate("/");
  }
  return (
    <div className="gpage">
      <Banner icon="travel" tone="sky" title={t("travel.title")} subtitle={t("travel.sub")} />
      <ul className="places">
        {catalog.habitats.map((h) => {
          const s = state.habitats.find((x) => x.id === h.id);
          const here = state.habitat === h.id;
          const { Far, Mid, Ground } = SCENES[h.id];
          return (
            <li key={h.id} className={`place${s.available ? "" : " is-locked"}`}>
              <svg viewBox="180 130 640 400" preserveAspectRatio="xMidYMid slice" className={`place-art place-${h.id} is-still`} aria-hidden="true"><Far /><Mid /><Ground /></svg>
              <div className="place-body">
                <h2>{tr(h.name)}</h2><p>{tr(h.description)}</p>
                <p className="small muted">{t("travel.grows")}</p>
                <div className="place-grows">{h.ingredients.map((i) => <Ingredient key={i} id={i} size={32} title={tr(by.ingredients[i].name)} />)}</div>
                {here ? <span className="tag ok">{t("travel.here")}</span> : s.available ? <button type="button" className="btn primary" onClick={() => go(h)} aria-label={`${t("travel.go")}: ${tr(h.name)}`}>{t("travel.go")}</button> : <p className="small"><b>{t("travel.need", { level: h.unlock.level, n: h.unlock.discoveries })}</b></p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
