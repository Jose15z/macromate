import { useRef, useState } from "react";
import { Segmented } from "../../components/ui/Basics";
import { useToast } from "../../components/ui/Feedback";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Creature from "../art/Creature";
import Decoration from "../art/Decoration";
import Ingredient from "../art/Ingredient";
import Banner from "../components/Banner";
import { Coins, GameGate } from "../components/bits";
import { useGame } from "../GameContext";

export default function Shop() {
  return <GameGate><ShopPage /></GameGate>;
}
const TABS = [["decorations", "shop.decor"], ["accessories", "shop.wear"], ["items", "shop.items"]];

function ShopPage() {
  const { t } = useT();
  const { catalog, state, by, tr, act } = useGame();
  const toast = useToast();
  const [tab, setTab] = useState("decorations");
  const ids = useRef({}); // one request id per purchase, kept until it succeeds
  const model = state.creatures.find((c) => c.id === state.companion);

  async function buy(item) {
    const id = (ids.current[item.id] ||= gameApi.newRequestId());
    const ok = await act(`buy:${item.id}`, () => gameApi.buy(item.id, id), { quiet: true });
    if (!ok) return;
    delete ids.current[item.id];
    toast(t("shop.got", { item: tr(item.name) }));
  }
  return (
    <div className="gpage">
      <Banner icon="shop" tone="coral" title={t("shop.title")} subtitle={t("shop.sub")}><Coins n={state.coins} size={28} /></Banner>
      <Segmented label={t("shop.title")} value={tab} onChange={setTab} options={TABS.map(([value, k]) => ({ value, label: t(k) }))} />
      <ul className="goods">
        {catalog[tab].map((item) => {
          const owned = tab !== "items" && state[tab][item.id];
          const missing = item.price - state.coins;
          return (
            <li key={item.id} className="good">
              <div className="good-art is-still">
                {tab === "decorations" ? <Decoration id={item.id} size={104} /> : tab === "items" ? <Ingredient id={item.id} size={84} /> : <Creature form={model.look || model.form} aurora={model.aurora} accessory={item.id} size={112} />}
              </div>
              <b>{tr(item.name)}</b>
              <span className="small muted">{item.description ? tr(item.description) : item.habitat ? t("shop.only", { habitat: tr(by.habitats[item.habitat].name) }) : ""}{tab === "items" && state.items[item.id] > 0 ? ` · ${t("shop.have", { n: state.items[item.id] })}` : ""}</span>
              {owned ? <span className="tag ok">{t("shop.owned")}</span>
                : item.level > state.level ? <span className="tag">{t("shop.level", { n: item.level })}</span>
                  : missing > 0 ? <span className="good-short"><Coins n={item.price} /><span className="small muted">{t("shop.short", { n: missing })}</span></span>
                    : <button type="button" className="btn primary" onClick={() => buy(item)}>{t("shop.buy")} <Coins n={item.price} /><span className="sr-only">: {tr(item.name)}</span></button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
