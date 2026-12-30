import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import AuthLayout from "../components/AuthLayout";
import PasswordField from "../components/PasswordField";
import GameIcon from "../game/art/GameIcon";
import { useT } from "../i18n";

const FEATURES = [["diary", "seo.f1"], ["log", "seo.f2"], ["today", "seo.f3"], ["report", "seo.f4"], ["camp", "seo.f5"]];

export default function Login() {
  const { login } = useAuth();
  const { t } = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email.trim(), password);
      const from = location.state?.from;
      navigate(from ? from.pathname + from.search : "/", { replace: true });
    } catch (err) {
      setError(err.message || t("auth.loginFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title={t("auth.loginTitle")}
      subtitle={t("auth.loginTagline")}
      footer={
        <>
          <p className="auth-switch">
            {t("auth.noAccount")} <Link to="/register" className="btn">{t("auth.createOne")}</Link>
          </p>
          <section className="login-features" aria-label={t("seo.heading")}>
            <h2>{t("seo.heading")}</h2>
            <ul>
              {FEATURES.map(([icon, key]) => <li key={key}><GameIcon name={icon} size={34} /><span>{t(key)}</span></li>)}
            </ul>
          </section>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="form">
        <label>
          {t("auth.email")}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <PasswordField
          label={t("auth.password")}
          aside={<Link to="/forgot" className="link small">{t("auth.forgot")}</Link>}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn primary lg block" disabled={busy}>
          {busy ? t("auth.loggingIn") : t("auth.login")}
        </button>
      </form>
    </AuthLayout>
  );
}
