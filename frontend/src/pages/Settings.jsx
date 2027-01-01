import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import * as api from "../api";
import { useAuth, usePrefs } from "../AuthContext";
import Icon from "../components/Icon";
import { PageHeader, Segmented } from "../components/ui/Basics";
import { useConfirm, useToast } from "../components/ui/Feedback";
import InfoTip from "../components/ui/InfoTip";
import Modal from "../components/ui/Modal";
import ModalCancel from "../components/ui/ModalCancel";
import * as gameApi from "../game/api";
import { useGame } from "../game/GameContext";
import SoundSettings from "../game/components/SoundSettings";
import { readQuality, saveQuality } from "../game/useMotion";
import { useT } from "../i18n";
import { useTheme } from "../theme";

const ACTIVITY_FACTORS = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const OBJECTIVE_ADJUST = { lose: 0.85, maintain: 1.0, gain: 1.1 };

function TargetCalculator({ onApply, onClose }) {
  const { t } = useT();
  const [sex, setSex] = useState("male");
  const [age, setAge] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState("light");
  const [objective, setObjective] = useState("maintain");

  const a = Number(age);
  const h = Number(height);
  const w = Number(weight);
  let result = null;
  if (a > 0 && h > 0 && w > 0) {
    // Mifflin-St Jeor
    const bmr = 10 * w + 6.25 * h - 5 * a + (sex === "male" ? 5 : -161);
    const kcal = Math.round(bmr * ACTIVITY_FACTORS[activity] * OBJECTIVE_ADJUST[objective]);
    const protein = Math.round(w * 1.8);
    const fat = Math.round((kcal * 0.25) / 9);
    const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);
    result = { kcal, protein, fat, carbs: Math.max(carbs, 0) };
  }

  return (
    <Modal
      title={t("goals.calc")}
      subtitle={t("goals.calcIntro")}
      onClose={onClose}
      actions={
        <>
          <ModalCancel>{t("common.cancel")}</ModalCancel>
          <button type="button" className="btn primary" disabled={!result} onClick={() => onApply(result)}>
            {t("goals.applyCalc")}
          </button>
        </>
      }
    >
      <div className="form">
        <div className="field">
          <span>{t("goals.sex")}</span>
          <Segmented
            block
            value={sex}
            onChange={setSex}
            options={[
              { value: "male", label: t("goals.male") },
              { value: "female", label: t("goals.female") },
            ]}
          />
        </div>
        <div className="grid-3">
          <label>
            {t("goals.age")}
            <input type="number" inputMode="numeric" min="10" max="110" value={age} onChange={(e) => setAge(e.target.value)} />
          </label>
          <label>
            {t("goals.height")}
            <input type="number" inputMode="numeric" min="100" max="250" value={height} onChange={(e) => setHeight(e.target.value)} />
          </label>
          <label>
            {t("goals.weight")}
            <input type="number" inputMode="decimal" min="25" max="400" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </label>
        </div>
        <label>
          {t("goals.activity")}
          <select value={activity} onChange={(e) => setActivity(e.target.value)}>
            {Object.keys(ACTIVITY_FACTORS).map((k) => (
              <option key={k} value={k}>
                {t(`goals.act.${k}`)}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span>{t("goals.objective")}</span>
          <Segmented
            block
            value={objective}
            onChange={setObjective}
            options={["lose", "maintain", "gain"].map((o) => ({ value: o, label: t(`goals.obj.${o}`) }))}
          />
        </div>
        {result ? (
          <div className="nutri-grid">
            <div className="nutri-cell">
              <span className="nutri-name">kcal</span>
              <strong className="num">{result.kcal.toLocaleString()}</strong>
            </div>
            {["protein", "carbs", "fat"].map((k) => (
              <div key={k} className="nutri-cell">
                <span className="nutri-name">
                  <span className={`dot c-${k}`} aria-hidden="true" />
                  {t(`dash.${k}`)}
                </span>
                <strong className="num">{result[k]} g</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted small">{t("goals.calcFill")}</p>
        )}
      </div>
    </Modal>
  );
}

function Section({ id, title, description, children }) {
  return (
    <section id={id} className="card settings-section" aria-labelledby={`${id}-title`}>
      <div className="settings-section-head">
        <h2 id={`${id}-title`}>{title}</h2>
        {description && <p className="muted small">{description}</p>}
      </div>
      <div className="settings-section-body">{children}</div>
    </section>
  );
}

function TargetsForm() {
  const { profile, saveProfile } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const [kcal, setKcal] = useState(profile?.kcal_goal ?? 2000);
  const [protein, setProtein] = useState(profile?.protein_goal ?? 150);
  const [carbs, setCarbs] = useState(profile?.carbs_goal ?? 250);
  const [fat, setFat] = useState(profile?.fat_goal ?? 70);
  const [water, setWater] = useState(profile?.water_goal_ml ?? 2000);
  const [showCalc, setShowCalc] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const macroKcal = Number(protein) * 4 + Number(carbs) * 4 + Number(fat) * 9;
  const mismatch = Math.abs(macroKcal - Number(kcal)) > Number(kcal) * 0.1;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await saveProfile({
        kcal_goal: Number(kcal),
        protein_goal: Number(protein),
        carbs_goal: Number(carbs),
        fat_goal: Number(fat),
        water_goal_ml: Number(water),
      });
      toast(t("toast.targetsSaved"));
    } catch (err) {
      setError(err.message || t("goals.saveError"));
    } finally {
      setBusy(false);
    }
  }

  function apply(result) {
    setKcal(result.kcal);
    setProtein(result.protein);
    setCarbs(result.carbs);
    setFat(result.fat);
    setShowCalc(false);
    toast(t("toast.calcApplied"));
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="callout">
        <Icon name="target" size={18} />
        <div className="grow">
          <strong>{t("settings.calcTitle")}</strong>
          <p className="muted small">{t("settings.calcText")}</p>
        </div>
        <button type="button" className="btn sm" onClick={() => setShowCalc(true)}>
          {t("settings.calcOpen")}
        </button>
      </div>

      <label>
        <span className="row">
          {t("goals.dailyCalories")}
          <InfoTip text={t("help.calorieGoal")} align="start" />
        </span>
        <span className="input-with-unit">
          <input type="number" inputMode="numeric" min="500" max="20000" value={kcal} onChange={(e) => setKcal(e.target.value)} required />
          <span className="unit">kcal</span>
        </span>
      </label>
      <div className="grid-3">
        {[
          ["protein", protein, setProtein],
          ["carbs", carbs, setCarbs],
          ["fat", fat, setFat],
        ].map(([k, v, set]) => (
          <label key={k}>
            <span className="row">
              <span className={`dot c-${k}`} aria-hidden="true" />
              {t(`dash.${k}`)}
            </span>
            <span className="input-with-unit">
              <input type="number" inputMode="numeric" min="1" max="2000" value={v} onChange={(e) => set(e.target.value)} required />
              <span className="unit">g</span>
            </span>
          </label>
        ))}
      </div>
      <p className={`small ${mismatch ? "warning-text" : "muted"}`}>
        {t("goals.macroSum", { kcal: Math.round(macroKcal).toLocaleString() })}
        {mismatch && ` ${t("settings.mismatch")}`}
      </p>
      <label>
        <span className="row">
          <Icon name="droplet" size={16} className="c-water" />
          {t("settings.waterGoal")}
        </span>
        <span className="input-with-unit">
          <input type="number" inputMode="numeric" min="250" max="10000" step="50" value={water} onChange={(e) => setWater(e.target.value)} required />
          <span className="unit">ml</span>
        </span>
      </label>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn primary" disabled={busy}>
          {busy ? t("common.saving") : t("goals.saveTargets")}
        </button>
      </div>
      {showCalc && <TargetCalculator onApply={apply} onClose={() => setShowCalc(false)} />}
    </form>
  );
}

function ProfileForm() {
  const { profile, user, saveProfile } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveProfile({ display_name: name.trim() });
      toast(t("toast.profileSaved"));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="profile-row">
        <span className="avatar lg" aria-hidden="true">
          {(name || user?.email || "?").charAt(0)}
        </span>
        <div className="stack-sm grow">
          <strong>{name || t("nav.profile")}</strong>
          <span className="muted small">{user?.email}</span>
        </div>
      </div>
      <label>
        {t("goals.displayName")}
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="nickname" />
      </label>
      <div className="row">
        <button className="btn primary" disabled={busy || name.trim() === (profile?.display_name ?? "")}>
          {busy ? t("common.saving") : t("settings.saveProfile")}
        </button>
      </div>
    </form>
  );
}

function Appearance() {
  const { t, lang, setLang } = useT();
  const { pref, setPref } = useTheme();
  return (
    <div className="form">
      <div className="field">
        <span>{t("settings.theme")}</span>
        <Segmented
          label={t("settings.theme")}
          value={pref}
          onChange={setPref}
          options={[
            { value: "light", label: t("theme.light"), icon: "sun" },
            { value: "dark", label: t("theme.dark"), icon: "moon" },
            { value: "system", label: t("theme.system"), icon: "monitor" },
          ]}
        />
        <span className="field-hint">{t("settings.themeHint")}</span>
      </div>
      <div className="field">
        <span>{t("account.language")}</span>
        <Segmented
          label={t("account.language")}
          value={lang}
          onChange={setLang}
          options={[
            { value: "en", label: "English" },
            { value: "es", label: "Español" },
          ]}
        />
      </div>
    </div>
  );
}

function Account() {
  const { t } = useT();
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deletePw, setDeletePw] = useState("");
  const [deleteErr, setDeleteErr] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function changePassword(e) {
    e.preventDefault();
    setPwError("");
    if (newPw.length < 8) {
      setPwError(t("auth.passwordTooShort"));
      return;
    }
    setPwBusy(true);
    try {
      await api.changePassword(currentPw, newPw);
      setCurrentPw("");
      setNewPw("");
      toast(t("account.passwordChanged"));
    } catch (err) {
      setPwError(err.message);
    } finally {
      setPwBusy(false);
    }
  }

  async function download(format) {
    try {
      await api.downloadExport(format);
      toast(t("toast.exported"));
    } catch (err) {
      toast.error(err.message || t("account.exportError"));
    }
  }

  async function signOut() {
    await logout();
    navigate("/login");
  }

  async function deleteAccount(e) {
    e.preventDefault();
    setDeleteErr("");
    setDeleteBusy(true);
    try {
      await api.deleteAccount(deletePw);
      api.setToken(null);
      window.location.assign("/login");
    } catch (err) {
      setDeleteErr(err.message);
      setDeleteBusy(false);
    }
  }

  return (
    <div className="stack">
      <form className="form" onSubmit={changePassword}>
        <h3>{t("account.changePassword")}</h3>
        <div className="grid-2">
          <label>
            {t("account.currentPassword")}
            <input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} autoComplete="current-password" />
          </label>
          <label>
            {t("account.newPassword")}
            <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" placeholder={t("auth.passwordPlaceholder")} />
          </label>
        </div>
        {pwError && <p className="error">{pwError}</p>}
        <div className="row">
          <button className="btn" disabled={pwBusy || !currentPw || !newPw}>
            {pwBusy ? t("common.saving") : t("account.changePassword")}
          </button>
        </div>
      </form>

      <hr className="divider" />

      <div className="settings-actions">
        <div className="settings-action">
          <div className="grow">
            <strong>{t("account.export")}</strong>
            <p className="muted small">{t("settings.exportText")}</p>
          </div>
          <div className="row">
            <button type="button" className="btn" onClick={() => download("csv")} aria-label={t("rep.csv")}><Icon name="download" size={16} />CSV</button>
            <button type="button" className="btn" onClick={() => download("json")} aria-label={t("rep.json")}><Icon name="download" size={16} />JSON</button>
          </div>
        </div>
        <div className="settings-action">
          <div className="grow">
            <strong>{t("privacy.title")}</strong>
            <p className="muted small">{t("privacy.text")}</p>
            <p className="muted small">{t("privacy.number", { id: user?.id })}</p>
          </div>
        </div>
        {user?.is_owner && (
          <div className="settings-action">
            <div className="grow">
              <strong>{t("own.title")}</strong>
              <p className="muted small">{t("own.text")}</p>
            </div>
            <Link className="btn" to="/insights">{t("own.open")}</Link>
          </div>
        )}
        <div className="settings-action">
          <div className="grow">
            <strong>{t("account.logout")}</strong>
            <p className="muted small">{t("settings.logoutText")}</p>
          </div>
          <button type="button" className="btn" onClick={signOut}>
            <Icon name="logout" size={16} />
            {t("account.logout")}
          </button>
        </div>
        <div className="settings-action danger-zone">
          <div className="grow">
            <strong>{t("account.delete")}</strong>
            <p className="muted small">{t("settings.deleteText")}</p>
          </div>
          <button type="button" className="btn danger" onClick={() => setDeleting(true)}>
            <Icon name="trash" size={16} />
            {t("account.delete")}
          </button>
        </div>
      </div>

      {deleting && (
        <Modal
          title={t("account.delete")}
          onClose={deleteBusy ? undefined : () => setDeleting(false)}
          actions={
            <>
              <ModalCancel disabled={deleteBusy}>{t("common.cancel")}</ModalCancel>
              <button type="submit" form="delete-form" className="btn danger solid" disabled={!deletePw || deleteBusy}>
                {deleteBusy ? t("common.loading") : t("account.deleteBtn")}
              </button>
            </>
          }
        >
          <form id="delete-form" className="form" onSubmit={deleteAccount}>
            <div className="alert danger">
              <Icon name="alert" size={18} />
              <span>{t("account.deleteWarning")}</span>
            </div>
            <label>
              {t("settings.confirmPassword")}
              <input type="password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} autoComplete="current-password" />
            </label>
            {deleteErr && <p className="error">{deleteErr}</p>}
          </form>
        </Modal>
      )}
    </div>
  );
}

function PrefSwitch({ name, label, hint, inverted = false }) {
  const { saveProfile } = useAuth();
  const prefs = usePrefs();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function change(on) {
    setBusy(true);
    try {
      await saveProfile({ prefs: { [name]: inverted ? !on : on } });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <label className="switch-row">
      <span><strong>{label}</strong><br /><span className="muted small">{hint}</span></span>
      <input type="checkbox" role="switch" checked={inverted ? !prefs[name] : prefs[name]} disabled={busy} onChange={(e) => change(e.target.checked)} />
    </label>
  );
}

function CampSettings() {
  const { t } = useT();
  const { enabled, state, reload } = useGame();
  const toast = useToast();
  const confirm = useConfirm();
  const [quality, setQuality] = useState(readQuality);
  async function startOver() {
    const ok = await confirm({ title: t("camp.set.reset"), message: t("camp.set.resetConfirm"), confirmLabel: t("camp.set.resetBtn"), danger: true });
    if (!ok) return;
    try {
      await gameApi.reset();
      await reload();
      toast(t("camp.set.resetDone"));
    } catch (err) {
      toast.error(err.message);
    }
  }
  return (
    <div className="stack">
      <PrefSwitch name="game" label={t("camp.set.game")} hint={t("camp.set.gameHint")} />
      {enabled && <PrefSwitch name="quests" label={t("camp.set.quests")} hint={t("camp.set.questsHint")} />}
      <PrefSwitch name="hide_calories" label={t("camp.set.calories")} hint={t("camp.set.caloriesHint")} />
      <PrefSwitch name="hide_targets" label={t("camp.set.targets")} hint={t("camp.set.targetsHint")} />
      <div className="field">
        <span>{t("camp.set.effects")}</span>
        <Segmented label={t("camp.set.effects")} value={quality} onChange={(v) => { saveQuality(v); setQuality(v); }} options={["auto", "full", "light"].map((v) => ({ value: v, label: t(`camp.set.${v}`) }))} />
        <span className="field-hint">{t("camp.set.effectsHint")}</span>
      </div>
      {enabled && <><hr className="divider" /><h3>{t("snd.title")}</h3><SoundSettings /></>}
      {enabled && state?.started && (
        <div className="settings-action danger-zone">
          <div className="grow"><strong>{t("camp.set.reset")}</strong><p className="muted small">{t("camp.set.resetHint")}</p></div>
          <button type="button" className="btn danger" onClick={startOver}>{t("camp.set.resetBtn")}</button>
        </div>
      )}
    </div>
  );
}

const SECTIONS = ["profile", "camp", "targets", "appearance", "account"];

export default function Settings() {
  const { t } = useT();
  const location = useLocation();

  useEffect(() => {
    const id = location.hash.slice(1);
    if (SECTIONS.includes(id)) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [location.hash]);

  return (
    <>
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <div className="settings-layout">
        <nav className="settings-nav" aria-label={t("settings.title")}>
          {SECTIONS.map((s) => (
            <a key={s} href={`#${s}`} className={`settings-nav-item${location.hash === `#${s}` ? " active" : ""}`}>
              {t(`settings.nav.${s}`)}
            </a>
          ))}
        </nav>
        <div className="col-stack grow">
          <Section id="profile" title={t("settings.nav.profile")} description={t("settings.profileText")}>
            <ProfileForm />
          </Section>
          <Section id="camp" title={t("settings.nav.camp")} description={t("settings.campText")}>
            <CampSettings />
          </Section>
          <Section id="targets" title={t("settings.nav.targets")} description={t("settings.targetsText")}>
            <TargetsForm />
          </Section>
          <Section id="appearance" title={t("settings.nav.appearance")} description={t("settings.appearanceText")}>
            <Appearance />
          </Section>
          <Section id="account" title={t("settings.nav.account")} description={t("settings.accountText")}>
            <Account />
          </Section>
        </div>
      </div>
    </>
  );
}
