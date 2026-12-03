import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import AuthLayout from "../components/AuthLayout";
import { useT } from "../i18n";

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
          <p className="muted">
            {t("auth.noAccount")} <Link to="/register" className="link">{t("auth.createOne")}</Link>
          </p>
          <section className="login-features" aria-label={t("seo.heading")}>
            <h2>{t("seo.heading")}</h2>
            <ul>
              <li>{t("seo.f1")}</li>
              <li>{t("seo.f2")}</li>
              <li>{t("seo.f3")}</li>
              <li>{t("seo.f4")}</li>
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
        <label>
          <span className="row-between">
            {t("auth.password")}
            <Link to="/forgot" className="link small">
              {t("auth.forgot")}
            </Link>
          </span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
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
