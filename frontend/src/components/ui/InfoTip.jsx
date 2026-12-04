import { useEffect, useId, useRef, useState } from "react";
import { useT } from "../../i18n";
import Icon from "../Icon";

/* Timing (Emil Kowalski): the first hovered tip waits briefly so passing
   the mouse over it does nothing; once one has been open, neighbours open
   instantly with no animation. Keyboard and tap open instantly too. */
const HOVER_DELAY = 400;
const WARM_WINDOW = 600;
let lastClosedAt = 0;
let anyOpen = false;

const isWarm = () => anyOpen || Date.now() - lastClosedAt < WARM_WINDOW;

/* Small "i" button that explains a metric. */
export default function InfoTip({ text, align = "center", label }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const timer = useRef(null);

  function show(immediate) {
    clearTimeout(timer.current);
    if (immediate || isWarm()) {
      setInstant(isWarm() || immediate === "keyboard");
      setOpen(true);
      anyOpen = true;
      return;
    }
    timer.current = setTimeout(() => {
      setInstant(false);
      setOpen(true);
      anyOpen = true;
    }, HOVER_DELAY);
  }

  function hide() {
    clearTimeout(timer.current);
    setOpen((was) => {
      if (was) {
        anyOpen = false;
        lastClosedAt = Date.now();
      }
      return false;
    });
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    function onDoc(e) {
      if (!ref.current?.contains(e.target)) hide();
    }
    function onKey(e) {
      if (e.key === "Escape") hide();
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
      onPointerEnter={(e) => e.pointerType === "mouse" && show(false)}
      onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
    >
      <button
        type="button"
        className="infotip-btn"
        aria-label={label || t("common.whatIsThis")}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => (open ? hide() : show("tap"))}
        onFocus={(e) => e.target.matches(":focus-visible") && show("keyboard")}
        onBlur={hide}
      >
        <Icon name="info" size={15} />
      </button>
      {open && (
        <span role="tooltip" id={id} className="infotip-pop" data-instant={instant || undefined}>
          {text}
        </span>
      )}
    </span>
  );
}
