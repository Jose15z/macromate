import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { useToast } from "../../components/ui/Feedback";
import { useDay } from "../../hooks";
import { useT } from "../../i18n";
import { todayISO } from "../../utils";
import * as gameApi from "../api";
import GameIcon from "../art/GameIcon";
import Ingredient from "../art/Ingredient";
import { currentHour, weatherOverride } from "../clock";
import CampFood from "../components/CampFood";
import QuestList from "../components/QuestList";
import VisitModal from "../components/VisitModal";
import { Coins, GameGate, LevelBar } from "../components/bits";
import { useGame } from "../GameContext";
import Scene from "../scene/Scene";
import { isNight, phaseAt } from "../scene/sky";
import { seasonFor } from "../season";
import { play, setCampSound } from "../sound";
import Start from "./Start";

const ACTIONS = [["quests", "/quests"], ["team", "/team"], ["decorate", "/decorate"], ["travel", "/travel"], ["play", "/games"]];

export default function Camp() {
  const { state, catalog } = useGame();
  if (state && !state.started && catalog) return <Start />;
  return <GameGate><CampHome /></GameGate>;
}

function useHour() {
  const [hour, setHour] = useState(currentHour);
  useEffect(() => {
    const id = setInterval(() => setHour(currentHour()), 60_000);
    return () => clearInterval(id);
  }, []);
  return hour;
}

function CampHome() {
  const { t } = useT();
  const { profile } = useAuth();
  const { state, by, tr, act, nameOf } = useGame();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: day } = useDay(todayISO());
  const hour = useHour();
  const [visiting, setVisiting] = useState(null);
  const [flying, setFlying] = useState(null);
  const night = isNight(hour);
  const season = seasonFor();
  const weather = weatherOverride() || state.weather;
  const team = useMemo(() => state.creatures.filter((c) => c.team_slot !== null).sort((a, b) => a.team_slot - b.team_slot), [state.creatures]);
  const placed = useMemo(() => state.placed.filter((p) => p.habitat === state.habitat), [state.placed, state.habitat]);
  const rank = state.week.gifts.filter((g) => g.reached).length;
  const gifts = [...state.week.late, ...state.week.gifts, ...state.album.gifts].filter((g) => g.reached && !g.claimed).length;
  const open = state.quests.filter((q) => !q.claimed).length;

  useEffect(() => {
    setCampSound(true, night);
    return () => setCampSound(false);
  }, [night]);

  const pet = useCallback(async (c) => {
    play("pet");
    const r = await act(`pet:${c.id}`, () => gameApi.pet(c.id), { quiet: true });
    if (r?.moment) toast(t("album.new", { name: nameOf(c), moment: tr(by.behaviors[r.moment].name).toLowerCase() }));
    else if (r?.friendship_up) toast(t("camp.friendUp", { name: nameOf(c) }));
  }, [act, by, nameOf, t, toast, tr]);

  async function gather() {
    if (!state.gather.ready) {
      const full = Object.values(state.items).reduce((a, b) => a + b, 0) >= state.bag_capacity;
      return toast(t(full ? "camp.bagFull" : "camp.gatherEmpty"));
    }
    const r = await act("gather", gameApi.gather, { quiet: true });
    if (!r?.items) return;
    play("gather");
    setFlying({ key: Date.now(), items: r.items });
    setTimeout(() => setFlying(null), 2600);
  }

  const labels = {
    pet: (c) => t("camp.petLabel", { name: nameOf(c) }), gather: t("camp.gather"), kitchen: t("camp.kitchen"), visitor: t("camp.visitor"), name: nameOf, slot: () => "",
  };
  const name = profile?.display_name;

  return (
    <div className="camp">
      <div className="camp-stage">
        <Scene habitat={state.habitat} hour={hour} weather={weather} season={season} team={team} placed={placed} visitor={state.visitor} gather={state.gather.ready} labels={labels} onPet={pet} onVisitor={() => setVisiting(state.visitor)} onGather={gather} onKitchen={() => navigate("/kitchen")} />
        <header className="hud">
          <h1 className="sr-only">{name ? t("camp.title", { name }) : t("camp.titlePlain")}</h1>
          <Link to="/profile" className="hud-pill hud-level">
            <b>{t("g.lv", { n: state.level })}</b><LevelBar />
          </Link>
          <span className="hud-pill hud-sky">{t(`g.phase.${phaseAt(hour)}`)} · {t(`g.weather.${weather}`)}</span>
          <Link to="/shop" className="hud-pill" aria-label={`${t("camp.shop")}: ${t("g.coins", { n: state.coins })}`}><Coins n={state.coins} /></Link>
          <Link to="/week" className="hud-pill hud-energy"><span className="sr-only">{t("week.open", { n: state.week.energy })}</span>
            <GameIcon name="flame" size={26} /><span className="hud-stack" aria-hidden="true"><b className="num">{state.week.energy.toLocaleString()}</b><small>{t(`week.rank${rank}`)}</small></span>
            {gifts > 0 && <i aria-hidden="true">{gifts}</i>}
          </Link>
        </header>
        <nav className="camp-actions" aria-label={t("nav.camp")}>
          {ACTIONS.map(([key, to]) => (
            <Link key={key} to={to} className="camp-action">
              <GameIcon name={key} size={32} /><span>{t(`camp.${key}`)}</span>
              {key === "quests" && open > 0 && <i aria-hidden="true">{open}</i>}
            </Link>
          ))}
        </nav>
        {flying && <Gathered key={flying.key} items={flying.items} label={t("camp.gathered")} />}
        <div className="camp-dock"><CampFood day={day} /></div>
      </div>
      <aside className="camp-side">
        <CampFood day={day} open />
        <section className="card"><div className="card-head"><h2>{t("camp.quests")}</h2><Link className="card-link" to="/quests">{t("camp.more")}</Link></div><QuestList compact /></section>
        <section className="card"><div className="card-head"><h2>{t("camp.bag")}</h2><Link className="card-link" to="/kitchen">{t("nav.kitchen")}</Link></div><Bag /></section>
      </aside>
      {visiting && <VisitModal visitor={visiting} onClose={() => setVisiting(null)} />}
    </div>
  );
}

export function Bag() {
  const { t } = useT();
  const { state, by, tr } = useGame();
  const items = Object.entries(state.items).filter(([, n]) => n > 0);
  if (!items.length) return <p className="muted small">{t("camp.gatherEmpty")}</p>;
  return <ul className="bag">{items.map(([id, n]) => <li key={id} title={tr((by.ingredients[id] || by.items[id])?.name)}><Ingredient id={id} size={36} title={tr((by.ingredients[id] || by.items[id])?.name)} /><b>{n}</b></li>)}</ul>;
}

function Gathered({ items, label }) {
  const list = Object.entries(items).flatMap(([id, n]) => Array.from({ length: n }, (_, i) => `${id}-${i}`));
  return (
    <div className="gathered" role="status">
      <span className="sr-only">{label}: {Object.entries(items).map(([id, n]) => `${n} ${id}`).join(", ")}</span>
      {list.map((k, i) => <span key={k} className="gathered-item" style={{ "--i": i, "--x": `${((i * 37) % 100) - 50}px` }}><Ingredient id={k.split("-")[0]} size={42} /></span>)}
    </div>
  );
}
