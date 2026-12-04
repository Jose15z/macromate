import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useT } from "../../i18n";
import Icon from "../Icon";
import { ModalCloseContext, prefersReducedMotion } from "./modalClose";

const EXIT_MS = 200;

/* Accessible dialog: centred on desktop, bottom sheet on mobile (CSS).
   Closes on Escape, backdrop click and ×, always through a short exit
   animation (faster than the entrance). Locks page scroll, traps focus and
   restores it on close. Children can close it via useModalClose(). */
export default function Modal({ title, subtitle, onClose, children, actions, wide = false, labelledBy }) {
  const { t } = useT();
  const ref = useRef(null);
  const autoId = useId();
  const titleId = labelledBy || `${autoId}-title`;
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);

  // keep the latest onClose without re-running the mount effect each render
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const requestClose = useCallback(() => {
    if (!onCloseRef.current || closingRef.current) return; // busy, or already leaving
    if (prefersReducedMotion()) {
      onCloseRef.current();
      return;
    }
    closingRef.current = true;
    setClosing(true);
    setTimeout(() => onCloseRef.current?.(), EXIT_MS);
  }, []);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const node = ref.current;
    const focusable = node?.querySelector("input:not([disabled]), select, textarea, [data-autofocus]");
    (focusable || node)?.focus({ preventScroll: true });

    function onKey(e) {
      if (e.key === "Escape") requestClose();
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
  }, [requestClose]);

  return (
    <ModalCloseContext.Provider value={requestClose}>
      <div
        className="overlay"
        data-closing={closing || undefined}
        onMouseDown={(e) => e.target === e.currentTarget && requestClose()}
      >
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
                <button type="button" className="icon-btn sm" onClick={requestClose} aria-label={t("common.close")}>
                  <Icon name="x" size={18} />
                </button>
              )}
            </div>
          )}
          {children}
          {actions && <div className="dialog-actions">{actions}</div>}
        </div>
      </div>
    </ModalCloseContext.Provider>
  );
}
