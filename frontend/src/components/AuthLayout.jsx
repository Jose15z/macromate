import { useState } from "react";
import { Link } from "react-router-dom";
import { currentHour } from "../game/clock";
import Scene from "../game/scene/Scene";
import { useT } from "../i18n";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const LABELS = { pet: () => "", visitor: "", slot: () => "" };
const friends = (...forms) => forms.map((form) => ({ id: form, form }));

/* Every signed-out page opens onto a different corner of the camp, at the
   visitor's own hour. The scene is scenery: hidden from assistive technology
   and out of the tab order. */
const PLACES = {
  meadow: { team: friends("chiguilo", "toastle", "zizzbit", "mosslet", "humbelle", "plipkin"), placed: [[0, "tent"]] },
  bay: { team: friends("chiguilo", "morfli", "plipkin", "tropillo", "mosslet"), placed: [[0, "tent"]] },
  forest: { team: friends("murmoth", "zarigo", "lunamorf", "mosslet"), placed: [] },
  andes: { team: friends("chiguilo", "fraylo", "tropillo", "humbelle"), placed: [] },
};

export default function AuthLayout({ title, subtitle, children, footer, place = "meadow" }) {
  const { t, lang, setLang } = useT();
  const [hour] = useState(currentHour);
  const { team, placed } = PLACES[place];
  const other = lang === "es" ? "en" : "es";
  return (
    <div className="auth-shell">
      <div className="auth-scene" aria-hidden="true" inert>
        <Scene habitat={place} hour={hour} weather="sunny" team={team} placed={placed.map(([slot, item]) => ({ slot, item }))} labels={LABELS} />
      </div>
      <header className="auth-top">
        <Link to="/login" className="brand" aria-label="Macro Garden">
          <Logo size={30} />
          <span className="brand-name">Macro Garden</span>
        </Link>
        <div className="auth-tools">
          <button type="button" className="auth-lang" onClick={() => setLang(other)} lang={other}><span className="sr-only">{other === "es" ? "Cambiar a español" : "Switch to English"}</span><span aria-hidden="true">{other.toUpperCase()}</span></button>
          <ThemeToggle />
        </div>
      </header>
      <aside className="auth-note">
        <p className="auth-note-title">{t("auth.visualTitle")}</p>
        <p>{t("auth.visualText")}</p>
      </aside>
      <main className="auth-card" id="main">
        <div className="auth-card-inner">
          <div className="auth-heading">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
