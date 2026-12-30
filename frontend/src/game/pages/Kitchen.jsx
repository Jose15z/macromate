import { useRef, useState } from "react";
import { EmptyState } from "../../components/ui/Basics";
import Modal from "../../components/ui/Modal";
import ModalCancel from "../../components/ui/ModalCancel";
import { useDay } from "../../hooks";
import { useT } from "../../i18n";
import { todayISO } from "../../utils";
import * as gameApi from "../api";
import Creature from "../art/Creature";
import Dish from "../art/Dish";
import Ingredient from "../art/Ingredient";
import Banner from "../components/Banner";
import FriendPicker from "../components/FriendPicker";
import { GameGate } from "../components/bits";
import { useGame } from "../GameContext";
import { Kitchen as Pot } from "../scene/Habitats";
import { play } from "../sound";
import { prefersReducedMotion } from "../../components/ui/modalClose";

export default function Kitchen() {
  return <GameGate><KitchenPage /></GameGate>;
}

function KitchenPage() {
  const { t } = useT();
  const { catalog, state, by, tr } = useGame();
  const [open, setOpen] = useState(null);
  const [sharing, setSharing] = useState(null);
  const { data: day } = useDay(todayISO());
  const entries = day ? day.meals.flatMap((m) => m.entries) : [];
  const have = (id) => state.items[id] || 0;
  const can = (r) => Object.entries(r.ingredients).every(([id, n]) => have(id) >= n);
  const order = (r) => (r.level > state.level ? 2 : can(r) ? 0 : 1);
  const recipes = [...catalog.recipes].sort((a, b) => order(a) - order(b) || a.level - b.level);

  const asked = (r) => r.course === state.week.request;
  // the cook's own pick: the craving first, then something never tried
  const auto = recipes.filter((r) => order(r) === 0).sort((a, b) => asked(b) - asked(a) || Boolean(state.recipes[a.id]) - Boolean(state.recipes[b.id]))[0];

  return (
    <div className="gpage">
      <Banner icon="kitchen" tone="yellow" title={t("kit.title")} subtitle={t("kit.sub")}><b className="num">{t("kit.cooked", { n: Object.keys(state.recipes).length, total: catalog.recipes.length })}</b></Banner>
      <section className="craving">
        <div className="craving-art"><Dish id={(auto || catalog.recipes.find(asked)).id} size={150} steam /></div>
        <div className="stack-sm"><p className="craving-label">{t("week.request")}</p><h2>{upper(t(`course.${state.week.request}`))}</h2>
          <button type="button" className="btn primary lg" disabled={!auto} onClick={() => setOpen(auto)}>{t(auto ? "kit.auto" : "kit.autoNone")}</button></div>
      </section>
      <div className="strip"><h2>{t("kit.choose")}</h2></div>
      <ul className="dishes">
        {recipes.map((r) => {
          const locked = r.level > state.level;
          return (
            <li key={r.id}>
              <button type="button" className={`dish-card${locked ? " is-locked" : can(r) ? " is-ready" : ""}`} disabled={locked} onClick={() => setOpen(r)}>
                {asked(r) && <span className="dish-flag">{t("kit.asked")}</span>}<Dish id={r.id} size={88} /><b>{tr(r.name)}</b>
                <span className="small">{locked ? t("kit.locked", { n: r.level }) : can(r) ? t("kit.ready") : t("kit.missing")}</span>
                <span className="dish-needs">{Object.entries(r.ingredients).map(([id, n]) => <span key={id} className={have(id) >= n ? "" : "is-short"}><Ingredient id={id} size={26} title={t("kit.have", { a: have(id), b: n, item: tr(by.ingredients[id].name) })} /><i className="num" aria-hidden="true">{Math.min(have(id), 99)}/{n}</i></span>)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <section className="card stack">
        <div><h2>{t("kit.share")}</h2><p className="muted">{t("kit.shareText")}</p></div>
        {entries.length === 0 ? <EmptyState title="" text={t("kit.shareNone")} /> : <ul className="share-list">{entries.map((e) => <li key={e.id}><span className="grow">{e.name}</span><button type="button" className="btn sm" onClick={() => setSharing(e)} aria-label={`${t("kit.shareBtn")}: ${e.name}`}>{t("kit.shareBtn")}</button></li>)}</ul>}
      </section>
      {open && <CookModal recipe={open} ready={can(open)} onClose={() => setOpen(null)} />}
      {sharing && <CookModal entry={sharing} ready onClose={() => setSharing(null)} />}
    </div>
  );
}

const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function CookModal({ recipe, entry, ready, onClose }) {
  const { t } = useT();
  const { state, by, tr, act, nameOf } = useGame();
  const [who, setWho] = useState(state.companion);
  const [phase, setPhase] = useState("choose");
  const [result, setResult] = useState(null);
  const id = useRef(gameApi.newRequestId());
  const friend = state.creatures.find((c) => c.id === who);
  const food = entry && (entry.name);

  async function go() {
    setPhase("cooking");
    play("cook");
    // the pot animation is part of the game, not a fake loading state: the
    // answer is requested at the same time, and it is skipped when motion is off
    const [r] = await Promise.all([
      recipe ? act("cook", () => gameApi.cook(recipe.id, who, id.current), { quiet: true }) : act("share", () => gameApi.shareMeal(entry.id, who), { quiet: true }),
      new Promise((ok) => setTimeout(ok, prefersReducedMotion() ? 0 : 1300)),
    ]);
    if (!r) return setPhase("choose");
    play("reveal");
    setResult(r);
    setPhase("done");
  }
  const dish = result && by.recipes[result.recipe];
  return (
    <Modal title={phase === "done" ? (recipe ? t("kit.bon", { name: nameOf(friend), dish: tr(dish.name).toLowerCase() }) : t("kit.sharing", { name: nameOf(friend), dish: tr(dish.name).toLowerCase(), food })) : recipe ? tr(recipe.name) : t("kit.share")}
      subtitle={phase === "choose" && entry ? food : undefined} onClose={phase === "cooking" ? undefined : onClose}
      actions={phase === "done" ? <ModalCancel className="btn primary">{t("g.continue")}</ModalCancel> : phase === "choose" && <><ModalCancel>{t("common.cancel")}</ModalCancel><button type="button" className="btn primary" disabled={!ready} onClick={go}>{ready ? t(recipe ? "kit.cook" : "kit.shareBtn") : t("kit.missing")}</button></>}>
      {phase === "choose" && <>
        {recipe && <div className="cook-top"><Dish id={recipe.id} size={120} steam /><ul className="cook-needs">{Object.entries(recipe.ingredients).map(([k, n]) => { const a = state.items[k] || 0; return <li key={k} className={a >= n ? "" : "is-short"}><Ingredient id={k} size={34} /><span>{t("kit.have", { a, b: n, item: tr(by.ingredients[k].name).toLowerCase() })}</span></li>; })}</ul></div>}
        <FriendPicker value={who} onChange={setWho} label={t("kit.for")} />
      </>}
      {phase === "cooking" && <div className="reveal" role="status"><svg viewBox="-90 -130 180 150" width="260" height="216" aria-hidden="true"><Pot x={0} y={0} /></svg>{recipe && Object.keys(recipe.ingredients).map((k, i) => <span key={k} className="drop" style={{ "--i": i }}><Ingredient id={k} size={38} /></span>)}<span className="sr-only">{t("kit.stirring")}</span></div>}
      {phase === "done" && <div className="served"><Creature form={friend.look || friend.form} aurora={friend.aurora} accessory={friend.accessory} pose="eating" size={190} /><Dish id={result.recipe} size={120} steam />
        <p className="center small" role="status">{[result.asked && t("kit.askedDone"), result.is_new && t("kit.newDish"), result.xp > 0 && `+${result.xp} XP`, result.coins > 0 && t("g.plusCoins", { n: result.coins }), result.friendship_up && t("camp.friendUp", { name: nameOf(friend) })].filter(Boolean).join(" · ")}</p></div>}
    </Modal>
  );
}
