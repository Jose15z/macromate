import { useRef, useState } from "react";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Creature from "../art/Creature";
import Banner from "../components/Banner";
import { GameGate } from "../components/bits";
import { useGame } from "../GameContext";
import BerryCatch from "../minigames/BerryCatch";
import CampCooking from "../minigames/CampCooking";
import GardenMatch from "../minigames/GardenMatch";
import { play } from "../sound";

const GAMES = [["berry_catch", BerryCatch, "chiguilo"], ["garden_match", GardenMatch, "mosslet"], ["camp_cooking", CampCooking, "toastle"]];

export default function Games() {
  return <GameGate><Arcade /></GameGate>;
}
function Arcade() {
  const { t } = useT();
  const { act } = useGame();
  const [id, setId] = useState(null);
  const [run, setRun] = useState(0);
  const [end, setEnd] = useState(null);
  const request = useRef("");
  const start = (g) => { request.current = gameApi.newRequestId(); setEnd(null); setRun((n) => n + 1); setId(g); };
  async function finish(score) {
    setEnd({ score });
    play("reveal");
    const r = await act("minigame", () => gameApi.playMinigame(id, score, request.current), { quiet: true });
    if (r) setEnd({ score, ...r });
  }
  const Game = GAMES.find(([g]) => g === id)?.[1];
  if (Game) return (
    <div className="gpage narrow">
      <Banner icon="play" tone="lavender" title={t(`mg.${id}`)} subtitle={end ? undefined : t(`mg.${id}.how`)}><button type="button" className="btn" onClick={() => setId(null)}>{t("mg.quit")}</button></Banner>
      {end ? (
        <div className="card center stack mg-end" role="status">
          <Creature form={GAMES.find(([g]) => g === id)[2]} pose="celebrating" size={180} />
          <h2>{t("mg.over")}</h2><p><b>{t("mg.score", { n: end.score })}</b></p>
          {"xp" in end && <p className="muted">{end.xp > 0 ? t("mg.reward", { xp: end.xp, coins: end.coins }) : t("mg.noReward")}</p>}
          <div><button type="button" className="btn primary lg" onClick={() => start(id)}>{t("mg.again")}</button></div>
        </div>
      ) : <Game key={run} onEnd={finish} />}
    </div>
  );
  return (
    <div className="gpage">
      <Banner icon="play" tone="lavender" title={t("mg.title")} subtitle={t("mg.sub")} />
      <ul className="games">{GAMES.map(([g, , form]) => <li key={g} className={`game-card game-${g}`}><Creature form={form} pose="playing" size={130} /><h2>{t(`mg.${g}`)}</h2><p>{t(`mg.${g}.how`)}</p><button type="button" className="btn primary" onClick={() => start(g)} aria-label={`${t("mg.start")}: ${t(`mg.${g}`)}`}>{t("mg.start")}</button></li>)}</ul>
    </div>
  );
}
