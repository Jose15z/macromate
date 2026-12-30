import { useState } from "react";
import { Link } from "react-router-dom";
import * as api from "../api";
import AuthLayout from "../components/AuthLayout";
import Icon from "../components/Icon";
import { useT } from "../i18n";

export default function Forgot() {
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout place="forest"
      title={t("forgot.title")}
      subtitle={t("forgot.text")}
      footer={
        <p className="muted">
          <Link to="/login" className="link">{t("forgot.back")}</Link>
        </p>
      }
    >
      {sent ? (
        <div className="alert">
          <Icon name="checkCircle" size={18} className="c-accent" />
          <span>{t("forgot.sent")}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="form">
          <label>
            {t("auth.email")}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="btn primary lg block" disabled={busy}>
            {busy ? t("forgot.sending") : t("forgot.send")}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
