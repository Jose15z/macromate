import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as api from "../api";
import AuthLayout from "../components/AuthLayout";
import Icon from "../components/Icon";
import PasswordField from "../components/PasswordField";
import { useT } from "../i18n";

export default function Reset() {
  const { t } = useT();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout place="andes" title={t("reset.title")} subtitle={t("reset.subtitle")}>
      {!token && (
        <div className="alert danger" role="alert">
          <Icon name="alert" size={18} />
          <span>{t("reset.invalid")}</span>
        </div>
      )}
      {done ? (
        <div className="stack">
          <div className="alert">
            <Icon name="checkCircle" size={18} className="c-accent" />
            <span>{t("reset.done")}</span>
          </div>
          <Link to="/login" className="btn primary lg block">
            {t("auth.login")}
          </Link>
        </div>
      ) : (
        token && (
          <form onSubmit={handleSubmit} className="form">
            <PasswordField
              label={t("reset.newPassword")}
              hint={t("auth.passwordHint")}
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              minLength={8}
            />
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="btn primary lg block" disabled={busy}>
              {busy ? t("reset.changing") : t("reset.confirm")}
            </button>
          </form>
        )
      )}
    </AuthLayout>
  );
}
