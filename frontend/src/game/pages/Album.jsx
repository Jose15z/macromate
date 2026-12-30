import { Link } from "react-router-dom";
import { useT } from "../../i18n";
import Banner from "../components/Banner";
import Gifts from "../components/Gifts";
import Moment from "../components/Moment";
import { Bar, GameGate } from "../components/bits";
import { useGame } from "../GameContext";

export default function Album() {
  return <GameGate><AlbumPage /></GameGate>;
}

function AlbumPage() {
  const { t } = useT();
  const { state, catalog } = useGame();
  const { seen, total, gifts } = state.album;
  const met = catalog.creatures.filter((c) => state.dex[c.id]);
  return (
    <div className="gpage">
      <Banner icon="album" tone="coral" title={t("album.title")} subtitle={t("album.sub")}>
        <b className="num">{t("album.seen", { n: seen, total })}</b>
        <Bar tone="pink" value={seen} max={total} label={t("album.title")} />
      </Banner>
      <p className="muted">{t("album.hint")}</p>
      <Gifts gifts={gifts} />
      {met.map((c) => <Page key={c.id} species={c} />)}
    </div>
  );
}

function Page({ species: c }) {
  const { t } = useT();
  const { state } = useGame();
  const got = c.behaviors.filter((b) => state.behaviors[`${c.id}:${b}`]).length;
  return (
    <section aria-labelledby={`m-${c.id}`}>
      <div className="strip"><h2 id={`m-${c.id}`}><Link to={`/collection/${c.id}`}>{c.name}</Link></h2><span className="num">{t("album.count", { a: got, b: c.behaviors.length })}</span></div>
      <MomentGrid species={c} />
    </section>
  );
}

export function MomentGrid({ species: c }) {
  const { t } = useT();
  const { state, by, tr } = useGame();
  return (
    <ul className="moments">
      {c.behaviors.map((b) => {
        const saw = Boolean(state.behaviors[`${c.id}:${b}`]);
        return <li key={b}><Moment form={c.id} behavior={b} pose={by.behaviors[b].pose} seen={saw} companion={c.id === "mosslet" ? "chiguilo" : "mosslet"} /><span className="small">{saw ? tr(by.behaviors[b].name) : t("album.unseen")}</span></li>;
      })}
    </ul>
  );
}
