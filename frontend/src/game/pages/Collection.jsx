import { useState } from "react";
import { Link } from "react-router-dom";
import { Segmented } from "../../components/ui/Basics";
import { useT } from "../../i18n";
import Creature from "../art/Creature";
import Banner from "../components/Banner";
import { Bar, GameGate, Hearts } from "../components/bits";
import { useGame } from "../GameContext";

export default function Collection() {
  return <GameGate><Matepedia /></GameGate>;
}

const EMPTY = { habitat: "", element: "", rarity: "" };

function Matepedia() {
  const { t } = useT();
  const { catalog, state, tr } = useGame();
  const [show, setShow] = useState("all");
  const [by, setBy] = useState(EMPTY);
  const mine = Object.fromEntries(state.creatures.map((c) => [c.form, c]));
  const options = (key) => [...new Set(catalog.creatures.map((c) => c[key]))];

  const rows = catalog.creatures.filter((c) => {
    const met = Boolean(state.dex[c.id]);
    const ok = { all: true, met, unmet: !met, favorites: mine[c.id]?.favorite, aurora: Boolean(state.auroras[c.id]), evolves: c.evolves.length > 0 }[show];
    return ok && (!by.habitat || c.habitats.includes(by.habitat)) && (!by.element || c.element === by.element) && (!by.rarity || c.rarity === by.rarity);
  });
  const select = (key, label, values, name) => (
    <label className="mini-field"><span>{label}</span>
      <select value={by[key]} onChange={(e) => setBy({ ...by, [key]: e.target.value })}><option value="">{t("dex.any")}</option>{values.map((v) => <option key={v} value={v}>{name(v)}</option>)}</select>
    </label>
  );
  return (
    <div className="gpage">
      <Banner icon="collection" tone="coral" title={t("dex.title")} subtitle={t("dex.sub", { n: Object.keys(state.dex).length, total: catalog.creatures.length })}><Bar tone="pink" value={Object.keys(state.dex).length} max={catalog.creatures.length} label={t("dex.title")} /><Link to="/album" className="btn sm">{t("album.open")}</Link></Banner>
      <div className="dex-filters">
        <Segmented label={t("dex.show")} value={show} onChange={setShow} options={["all", "met", "unmet", "favorites", "aurora", "evolves"].map((v) => ({ value: v, label: t(`dex.${v}`) }))} />
        <div className="mini-fields">
          {select("habitat", t("dex.habitat"), catalog.habitats.map((h) => h.id), (v) => tr(catalog.habitats.find((h) => h.id === v).name))}
          {select("element", t("dex.element"), options("element"), (v) => t(`element.${v}`))}
          {select("rarity", t("dex.rarity"), options("rarity"), (v) => t(`rarity.${v}`))}
        </div>
      </div>
      {rows.length === 0 && <div className="card center stack"><p>{t("dex.none")}</p><div><button type="button" className="btn" onClick={() => { setShow("all"); setBy(EMPTY); }}>{t("dex.clear")}</button></div></div>}
      <ul className="dex">
        {rows.map((c) => {
          const met = Boolean(state.dex[c.id]);
          const own = mine[c.id];
          return (
            <li key={c.id}>
              <Link to={`/collection/${c.id}`} className={`dex-card el-${c.element}${met ? "" : " is-unmet"}`}>
                <span className="dex-no num">{t("dex.no", { n: String(c.number).padStart(2, "0") })}</span>
                {own?.favorite && <span className="dex-fav" role="img" aria-label={t("dex.favorite")}><svg width="18" height="18" viewBox="-10 -11 20 19"><path d="M0 7 C-11 -1 -9 -10 -4 -9 C-1 -9 0 -7 0 -6 C0 -7 1 -9 4 -9 C9 -10 11 -1 0 7Z" fill="currentColor" /></svg></span>}
                <span className="is-still"><Creature form={c.id} size={118} silhouette={!met} aurora={Boolean(own?.aurora)} /></span>
                <b>{met ? c.name : t("dex.unknown")}</b>
                {own ? <Hearts level={own.friendship_level} label={t(`dex.f${own.friendship_level}`)} /> : <span className="small muted">{t(`rarity.${c.rarity}`)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="muted small">{t("dex.odds")}</p>
    </div>
  );
}
