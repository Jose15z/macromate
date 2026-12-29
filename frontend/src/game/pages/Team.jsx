import { Link } from "react-router-dom";
import { PageHeader } from "../../components/ui/Basics";
import { useToast } from "../../components/ui/Feedback";
import Icon from "../../components/Icon";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Creature from "../art/Creature";
import { GameGate, Hearts } from "../components/bits";
import { useGame } from "../GameContext";

const SIZE = 6;
export default function Team() {
  return <GameGate><TeamPage /></GameGate>;
}

function TeamPage() {
  const { t } = useT();
  const { state, act, nameOf } = useGame();
  const toast = useToast();
  const team = state.creatures.filter((c) => c.team_slot !== null).sort((a, b) => a.team_slot - b.team_slot);
  const home = state.creatures.filter((c) => c.team_slot === null);
  const save = (ids) => act("team", () => gameApi.setTeam(ids));
  const ids = team.map((c) => c.id);
  const add = (c) => (ids.length >= SIZE ? toast(t("team.full")) : save([...ids, c.id]));

  const lead = (c) => <button type="button" className="icon-btn outlined" onClick={() => save([c.id, ...ids.filter((x) => x !== c.id)].slice(0, SIZE))} aria-label={t("team.lead", { name: nameOf(c) })} title={t("team.lead", { name: nameOf(c) })}><Icon name="home" size={18} /></button>;

  return (
    <div className="gpage">
      <PageHeader title={t("team.title")} subtitle={t("team.sub")} />
      <section className="team-hill" aria-labelledby="hill"><h2 id="hill">{t("team.companion")}</h2>
        <Link to={`/collection/${team[0].form}`}><Creature form={team[0].look || team[0].form} aurora={team[0].aurora} accessory={team[0].accessory} size={190} /><b>{nameOf(team[0])}</b></Link>
      </section>
      <section aria-labelledby="helpers"><h2 id="helpers">{t("team.helpers")}</h2>
        <ul className="members">
          {team.slice(1).map((c) => <Member key={c.id} c={c}>{lead(c)}<button type="button" className="icon-btn outlined" onClick={() => save(ids.filter((x) => x !== c.id))} aria-label={t("team.remove", { name: nameOf(c) })} title={t("team.remove", { name: nameOf(c) })}><Icon name="minus" size={18} /></button></Member>)}
          {Array.from({ length: SIZE - team.length }, (_, i) => <li key={i} className="member is-empty">{t("team.empty")}</li>)}
        </ul>
      </section>
      <section aria-labelledby="home"><h2 id="home">{t("team.rest")}</h2>
        {home.length === 0 ? <p className="muted">{t("team.none")}</p> : <ul className="members">{home.map((c) => <Member key={c.id} c={c}>{lead(c)}<button type="button" className="icon-btn outlined" onClick={() => add(c)} aria-label={t("team.add", { name: nameOf(c) })} title={t("team.add", { name: nameOf(c) })}><Icon name="plus" size={18} /></button></Member>)}</ul>}
      </section>
    </div>
  );
}

function Member({ c, children }) {
  const { t } = useT();
  const { nameOf } = useGame();
  return (
    <li className="member">
      <Link to={`/collection/${c.form}`}><Creature form={c.look || c.form} aurora={c.aurora} accessory={c.accessory} size={92} seed={c.friendship} /><b>{nameOf(c)}</b></Link>
      <Hearts level={c.friendship_level} label={t(`dex.f${c.friendship_level}`)} />
      <span className="member-actions">{children}</span>
    </li>
  );
}
