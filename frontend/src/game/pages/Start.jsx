import { useState } from "react";
import { useAuth } from "../../AuthContext";
import { useToast } from "../../components/ui/Feedback";
import { useT } from "../../i18n";
import * as gameApi from "../api";
import Creature from "../art/Creature";
import { currentHour } from "../clock";
import { useGame } from "../GameContext";
import Scene from "../scene/Scene";
import { play } from "../sound";

const LABELS = { pet: () => "", gather: "", kitchen: "", visitor: "", slot: () => "" };
const COMPANY = [{ id: "chiguilo", form: "chiguilo" }];

/* First visit: hello, pick a friend, optional name. Two steps, skippable,
   and it never asks for weight, height or goals. */
export default function Start() {
  const { t } = useT();
  const { saveProfile } = useAuth();
  const { catalog, act, tr } = useGame();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const starters = catalog.creatures.filter((c) => c.starter);
  const [pick, setPick] = useState(starters[0].id);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const chosen = starters.find((c) => c.id === pick);

  async function begin(e) {
    e.preventDefault();
    setBusy(true);
    const ok = await act("start", () => gameApi.start(pick, name.trim()));
    if (ok) {
      play("reveal");
      toast(t("start.ready"));
    } else setBusy(false);
  }
  async function skip() {
    setBusy(true);
    try {
      await saveProfile({ prefs: { game: false } });
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="start">
      <div className="start-scene" aria-hidden="true" inert=""><Scene habitat="meadow" hour={currentHour()} weather="sunny" team={COMPANY} labels={LABELS} still /></div>
      <section className="start-card" aria-labelledby="start-title">
        <p className="muted small">{t("start.step", { a: step, b: 2 })}</p>
        {step === 1 ? (
          <>
            <h1 id="start-title">{t("start.title")}</h1>
            <p>{t("start.text")}</p>
            <p className="note mint">{t("start.promise")}</p>
            <button type="button" className="btn primary lg block" onClick={() => setStep(2)}>{t("start.next")}</button>
            <button type="button" className="btn ghost block" onClick={skip} disabled={busy}>{t("start.skip")}</button>
            <p className="muted small center">{t("start.skipHint")}</p>
          </>
        ) : (
          <form onSubmit={begin} className="stack">
            <h1 id="start-title">{t("start.choose")}</h1>
            <div className="starters" role="radiogroup" aria-labelledby="start-title">
              {starters.map((c) => (
                <label key={c.id} className={`starter el-${c.element}`}>
                  <input type="radio" name="starter" value={c.id} checked={pick === c.id} onChange={() => { setPick(c.id); play("tap"); }} />
                  <Creature form={c.id} size={112} pose={pick === c.id ? "happy" : "idle"} />
                  <b>{c.name}</b>
                </label>
              ))}
            </div>
            <p aria-live="polite"><b>{tr(chosen.personality)}.</b> {tr(chosen.description)}</p>
            <div className="field"><label htmlFor="nick">{t("start.name")}</label><input id="nick" value={name} maxLength={24} placeholder={t("start.namePlaceholder")} onChange={(e) => setName(e.target.value)} autoComplete="off" /></div>
            <button type="submit" className="btn primary lg block" disabled={busy}>{t("start.begin")}</button>
            <p className="muted small center">{t("start.chooseHint")}</p>
          </form>
        )}
      </section>
    </div>
  );
}
