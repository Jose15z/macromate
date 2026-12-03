import { useEffect, useId, useRef } from "react";
import { useT } from "../../i18n";
import Icon from "../Icon";

/* Accessible dialog: centred on desktop, bottom sheet on mobile (CSS).
   Closes on Escape and backdrop click, locks page scroll, restores focus. */
export default function Modal({ title, subtitle, onClose, children, actions, wide = false, labelledBy }) {
  const { t } = useT();
  const ref = useRef(null);
  const autoId = useId();
  const titleId = labelledBy || `${autoId}-title`;

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const node = ref.current;
    const focusable = node?.querySelector(
      "input:not([disabled]), select, textarea, [data-autofocus]"
    );
    (focusable || node)?.focus({ preventScroll: true });

    function onKey(e) {
      if (e.key === "Escape") onClose?.();
      if (e.key !== "Tab" || !node) return;
      const items = node.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        ref={ref}
        className={`dialog${wide ? " wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
      >
        {title && (
          <div className="dialog-head">
            <div className="stack-sm">
              <h2 id={titleId}>{title}</h2>
              {subtitle && <p className="muted small">{subtitle}</p>}
            </div>
            {onClose && (
              <button type="button" className="icon-btn sm" onClick={onClose} aria-label={t("common.close")}>
                <Icon name="x" size={18} />
              </button>
            )}
          </div>
        )}
        {children}
        {actions && <div className="dialog-actions">{actions}</div>}
      </div>
    </div>
  );
}
