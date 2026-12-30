import { useId, useState } from "react";
import { useT } from "../i18n";

/* A password box that can be read back before sending it. */
export default function PasswordField({ label, aside, hint, value, onChange, ...input }) {
  const { t } = useT();
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="password-field">
      <div className="row-between">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div className="password-box">
        <input id={id} type={shown ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined} autoCapitalize="none" spellCheck={false} required {...input} />
        <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label={t("auth.showPassword")}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {shown ? <><path d="M2.5 12 C6 5.5 18 5.5 21.5 12 C18 18.5 6 18.5 2.5 12Z" /><circle cx="12" cy="12" r="3" fill="currentColor" /></> : <path d="M3 10 C7 15.5 17 15.5 21 10 M5.5 13 l-2 2.6 M10 14.8 l-.7 3 M14 14.8 l.7 3 M18.5 13 l2 2.6" />}
          </svg>
        </button>
      </div>
      {hint && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
    </div>
  );
}
