import { Link } from "react-router-dom";
import { useT } from "../i18n";
import ThemeToggle from "./ThemeToggle";
import Logo from "./Logo";

/* Two-panel layout for signed-out pages: the form on the left, a food
   photograph with the product promise on the right (hidden on mobile). */
export default function AuthLayout({ title, subtitle, children, footer }) {
  const { t } = useT();
  return (
    <div className="auth-shell">
      <div className="auth-panel">
        <div className="auth-panel-top">
          <Link to="/login" className="brand" aria-label="MacroMate">
            <Logo size={30} />
            <span className="brand-name">MacroMate</span>
          </Link>
          <ThemeToggle />
        </div>
        <main className="auth-panel-body" id="main">
          <div className="stack-sm auth-heading">
            <h1>{title}</h1>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
        </main>
      </div>
      <aside className="auth-visual" aria-hidden="true">
        <div className="auth-visual-copy">
          <h2>{t("auth.visualTitle")}</h2>
          <p>{t("auth.visualText")}</p>
        </div>
      </aside>
    </div>
  );
}
