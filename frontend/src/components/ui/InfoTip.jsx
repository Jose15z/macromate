import { useEffect, useId, useRef, useState } from "react";
import { useT } from "../../i18n";
import Icon from "../Icon";

/* Small "i" button that explains a metric. Opens on hover, focus or tap;
   closes on Escape or outside click. */
export default function InfoTip({ text, align = "center", label }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e) {
      if (!ref.current?.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span
      ref={ref}
      className={`infotip${align !== "center" ? ` align-${align}` : ""}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="infotip-btn"
        aria-label={label || t("common.whatIsThis")}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <Icon name="info" size={15} />
      </button>
      {open && (
        <span role="tooltip" id={id} className="infotip-pop">
          {text}
        </span>
      )}
    </span>
  );
}
