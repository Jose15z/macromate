import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useToast } from "../../components/ui/Feedback";
import { Segmented } from "../../components/ui/Basics";
import Icon from "../../components/Icon";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Creature from "../art/Creature";
import Ingredient from "../art/Ingredient";
import Evolution from "../components/Evolution";
import { Bar, GameGate, Hearts } from "../components/bits";
import { useGame } from "../GameContext";
import { play } from "../sound";
import { MomentGrid } from "./Album";

export default function CreaturePage() {
  const { id } = useParams();
  return <GameGate><Entry key={id} id={id} /></GameGate>;
}

/** All forms in a species' growth line, in order. */
function lineOf(id, creatures) {
  const before = (x) => creatures.find((c) => c.evolves.some((e) => e.to === x))?.id;
  let root = id;
  while (before(root)) root = before(root);
  const out = [];
  const walk = (x) => { out.push(x); creatures.find((c) => c.id === x).evolves.forEach((e) => walk(e.to)); };
  walk(root);
  return out;
}

function Entry({ id }) {
  const { t, lang } = useT();
  const { state, catalog, by, tr, act, nameOf } = useGame();
  const toast = useToast();
  const [evolving, setEvolving] = useState(null);
  const [pose, setPose] = useState("idle");
  const species = by.creatures[id];
  if (!species) return <div className="card center stack"><p>{t("dex.notFound")}</p><Link to="/collection" className="btn">{t("dex.title")}</Link></div>;

  const met = Boolean(state.dex[id]);
  const line = lineOf(id, catalog.creatures);
  const own = state.creatures.find((c) => c.form === id) || state.creatures.find((c) => line.includes(c.id));
  const mine = own?.form === id ? own : null;
  const back = <Link to="/collection" className="btn ghost sm back"><Icon name="chevronLeft" size={18} />{t("dex.title")}</Link>;

  const patch = async (changes) => {
    const ok = await act(`edit:${own.id}`, () => gameApi.customise(own.id, changes));
    if (ok) play("tap");
    return ok;
  };
  async function evolve(e) {
    const from = own.form, name = nameOf(own);
    const r = await act(`evolve:${own.id}`, () => gameApi.evolve(own.id, e.to), { quiet: true });
    if (r && !r.repeat) setEvolving({ from, to: e.to, name, aurora: own.aurora });
  }
  function pet() {
    setPose("happy");
    setTimeout(() => setPose("idle"), 1600);
    play("pet");
    act(`pet:${own.id}`, () => gameApi.pet(own.id), { quiet: true });
  }

  if (!met) {
    const places = species.habitats.map((h) => tr(by.habitats[h].name)).join(", ");
    return (
      <div className="gpage">{back}
        <article className={`dexentry el-${species.element}`}>
          <div className="dexentry-stage"><Creature form={id} silhouette size={240} /></div>
          <div className="dexentry-body"><p className="num muted">{t("dex.no", { n: String(species.number).padStart(2, "0") })}</p><h1>{t("dex.unknown")}</h1><p>{species.wild ? t("dex.hint", { places }) : t("dex.hintGrow")}</p><Tags species={species} /></div>
        </article>
      </div>
    );
  }
  const reached = own ? line.filter((x) => state.dex[x]) : [];
  return (
    <div className="gpage">{back}
      <article className={`dexentry el-${species.element}`}>
        <div className="dexentry-stage">
          {mine
            ? <button type="button" className="dexentry-pet" onClick={pet} aria-label={t("camp.petLabel", { name: nameOf(mine) })}><Creature form={mine.look || id} aurora={mine.aurora} accessory={mine.accessory} pose={pose} size={260} /></button>
            : <Creature form={id} size={250} title={species.name} />}
        </div>
        <div className="dexentry-body">
          <div className="row-between">
            <p className="num muted">{t("dex.no", { n: String(species.number).padStart(2, "0") })}</p>
            {mine && <button type="button" className={`btn sm${mine.favorite ? " primary" : ""}`} aria-pressed={mine.favorite} onClick={() => patch({ favorite: !mine.favorite })}>{t("dex.favorite")}</button>}
          </div>
          <h1>{mine?.nickname || species.name}</h1>
          {mine?.nickname && <p className="muted">{species.name}</p>}
          <Tags species={species} />
          <p className="dexentry-text">{tr(species.description)}</p>
          {mine && (
            <div className="friend-box">
              <div className="row-between"><b>{t("dex.friendship")}: {t(`dex.f${mine.friendship_level}`)}</b><Hearts level={mine.friendship_level} label={`${mine.friendship_level}/5`} /></div>
              <Bar tone="pink" value={mine.friendship_next ? mine.friendship - mine.friendship_floor : 1} max={mine.friendship_next ? mine.friendship_next - mine.friendship_floor : 1} label={t("dex.friendship")} />
            </div>
          )}
        </div>
      </article>

      <div className="dexentry-grid">
        <section className="card"><h2>{t("dex.about")}</h2>
          <dl className="facts">
            <div><dt>{t("dex.personality")}</dt><dd>{tr(species.personality)}</dd></div>
            <div><dt>{t("dex.ability")}</dt><dd>{tr(species.ability)}</dd></div>
            {own && <div><dt>{t("dex.inCamp")}</dt><dd>{t("dex.metOn", { date: new Date(own.met_at).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }) })}</dd></div>}
          </dl>
          <h3>{t("dex.behaviors")}</h3>
          <MomentGrid species={species} />
          <div><Link to="/album" className="btn sm">{t("album.open")}</Link></div>
        </section>

        {mine && <Treats friend={mine} species={species} onHappy={() => { setPose("eating"); setTimeout(() => setPose("idle"), 1800); }} />}

        {line.length > 1 && (
          <section className="card"><h2>{t("dex.family")}</h2>
            <ol className="line">{line.map((x) => <li key={x}><Link to={`/collection/${x}`} aria-current={x === id ? "page" : undefined}><span className="is-still"><Creature form={x} silhouette={!state.dex[x]} size={84} /></span><span>{state.dex[x] ? by.creatures[x].name : "???"}</span></Link></li>)}</ol>
            {mine?.evolutions.map((e) => {
              const needs = [[mine.friendship_level >= e.friendship, t("dex.needFriend", { n: e.friendship })], [state.level >= e.level, t("dex.needLevel", { n: e.level })], [(state.items[e.item] || 0) > 0, t("dex.needItem", { item: tr(by.items[e.item].name) })]];
              const target = state.dex[e.to] ? by.creatures[e.to].name : "???";
              return (
                <div key={e.to} className="evolve-box">
                  <p className="small muted">{t("dex.needs")}</p>
                  <ul>{needs.map(([ok, text]) => <li key={text} className={ok ? "ok" : ""}><Icon name={ok ? "check" : "minus"} size={16} />{text}</li>)}</ul>
                  <button type="button" className="btn primary" disabled={!e.ready} onClick={() => evolve(e)}>{t("dex.evolve", { name: target })}</button>
                </div>
              );
            })}
          </section>
        )}

        {mine && (
          <section className="card"><h2>{t("dex.look")}</h2>
            <Nickname value={mine.nickname} label={t("dex.nickname")} save={t("dex.save")} onSave={async (nickname) => (await patch({ nickname })) && toast(t("dex.saved"))} />
            {reached.length > 1 && <Segmented label={t("dex.look")} value={mine.look || id} onChange={(look) => patch({ look })} options={reached.map((x) => ({ value: x, label: by.creatures[x].name }))} />}
            {state.auroras[mine.id] && <Segmented label={t("dex.colors")} value={mine.aurora} onChange={(aurora) => patch({ aurora })} options={[{ value: false, label: t("dex.usual") }, { value: true, label: t("dex.aurora") }]} />}
            <h3>{t("dex.wear")}</h3>
            {Object.keys(state.accessories).length === 0 ? <Link to="/shop" className="btn sm">{t("dex.toShop")}</Link> : (
              <div className="wardrobe">
                {["", ...Object.keys(state.accessories)].map((a) => (
                  <button key={a} type="button" aria-pressed={(mine.accessory || "") === a} onClick={() => patch({ accessory: a })}>
                    <span className="is-still"><Creature form={mine.look || id} aurora={mine.aurora} accessory={a} size={64} /></span><span>{a ? tr(by.accessories[a].name) : t("dex.nothing")}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      {evolving && <Evolution {...evolving} onClose={() => setEvolving(null)} />}
    </div>
  );
}

function Treats({ friend, species, onHappy }) {
  const { t } = useT();
  const { state, by, tr, act, nameOf } = useGame();
  const toast = useToast();
  const bag = Object.keys(state.items).filter((id) => by.ingredients[id]);
  const known = friend.friendship_level >= 2; // it tells you once you are past hello
  const name = nameOf(friend);
  async function give(item) {
    const r = await act(`treat:${friend.id}`, () => gameApi.treat(friend.id, item), { quiet: true });
    if (!r) return;
    if (r.full) return toast(t("treat.full", { name }));
    onHappy();
    play("pet");
    toast(t(r.loved ? "treat.loved" : "treat.liked", { name }));
  }
  return (
    <section className="card"><h2>{t("treat.title")}</h2>
      <p className="muted">{t("treat.text")}</p>
      <p className="week-loves">{known && <Ingredient id={species.loves} size={30} />}<b>{known ? t("treat.loves", { item: tr(by.ingredients[species.loves].name).toLowerCase() }) : t("treat.lovesHidden")}</b></p>
      {bag.length === 0 ? <p>{t("treat.none")}</p> : <ul className="bag treats">{bag.map((id) => <li key={id}><button type="button" onClick={() => give(id)}><span className="sr-only">{t("treat.give", { item: tr(by.ingredients[id].name).toLowerCase() })}</span><Ingredient id={id} size={38} /><b aria-hidden="true">{state.items[id]}</b></button></li>)}</ul>}
    </section>
  );
}

function Tags({ species }) {
  const { t } = useT();
  return <p className="tags"><span className="tag el">{t(`element.${species.element}`)}</span><span className="tag">{t(`rarity.${species.rarity}`)}</span><span className="tag">{t(`specialty.${species.specialty}`)}</span></p>;
}

function Nickname({ value, label, save, onSave }) {
  const [name, setName] = useState(value || "");
  return (
    <form className="inline-form" onSubmit={(e) => { e.preventDefault(); onSave(name.trim()); }}>
      <label className="mini-field grow"><span>{label}</span><input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoComplete="off" /></label>
      <button type="submit" className="btn" disabled={name.trim() === (value || "")}>{save}</button>
    </form>
  );
}
