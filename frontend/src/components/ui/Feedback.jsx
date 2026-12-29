import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useT } from "../../i18n";
import Icon from "../Icon";
import Modal from "./Modal";
import { prefersReducedMotion, useModalClose } from "./modalClose";

const TOAST_EXIT_MS = 200;

/* Confirm buttons close through the modal so the sheet animates out. */
function ConfirmActions({ dialog, resultRef, cancelLabel, confirmLabel }) {
  const close = useModalClose();
  return (
    <>
      <button
        type="button"
        className="btn ghost"
        onClick={() => {
          resultRef.current = false;
          close();
        }}
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        className={`btn ${dialog.danger ? "danger solid" : "primary"}`}
        onClick={() => {
          resultRef.current = true;
          close();
        }}
        data-autofocus
      >
        {confirmLabel}
      </button>
    </>
  );
}

/* App-wide feedback: toasts for completed actions and a promise-based
   confirm dialog for destructive ones.
     const toast = useToast();   toast("Saved")  /  toast.error("…")
     const confirm = useConfirm(); if (await confirm({...})) … */

const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
  const { t } = useT();
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);
  const resultRef = useRef(false);
  const nextId = useRef(1);

  // toasts leave with a short fade/slide, then unmount
  const dismiss = useCallback((id) => {
    if (prefersReducedMotion()) {
      setToasts((list) => list.filter((x) => x.id !== id));
      return;
    }
    setToasts((list) => list.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), TOAST_EXIT_MS);
  }, []);

  const push = useCallback(
    (message, { kind = "success", action, duration = 4000 } = {}) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, message, kind, action }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const toastError = useCallback(
    (message, opts) => push(message, { ...opts, kind: "error", duration: 6000 }),
    [push]
  );

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        resultRef.current = false;
        setDialog(opts);
      }),
    []
  );

  function close() {
    const result = resultRef.current;
    resultRef.current = false;
    resolver.current?.(result);
    resolver.current = null;
    setDialog(null);
  }

  return (
    <FeedbackContext.Provider value={{ push, toastError, confirm }}>
      {children}

      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className={`toast${x.kind === "error" ? " error" : ""}`} data-leaving={x.leaving || undefined}>
            <Icon
              name={x.kind === "error" ? "alert" : "checkCircle"}
              size={18}
              className="toast-icon"
            />
            <span className="toast-msg">{x.message}</span>
            {x.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  x.action.onClick();
                  dismiss(x.id);
                }}
              >
                {x.action.label}
              </button>
            )}
          </div>
        ))}
      </div>

      {dialog && (
        <Modal
          title={dialog.title}
          onClose={close}
          actions={
            <ConfirmActions
              dialog={dialog}
              resultRef={resultRef}
              cancelLabel={dialog.cancelLabel || t("common.cancel")}
              confirmLabel={dialog.confirmLabel || t("common.confirm")}
            />
          }
        >
          {dialog.message && <p className="muted">{dialog.message}</p>}
        </Modal>
      )}
    </FeedbackContext.Provider>
  );
}

export function useToast() {
  const { push, toastError } = useContext(FeedbackContext);
  return useMemo(() => Object.assign((message, opts) => push(message, opts), { error: toastError }), [push, toastError]);
}

export function useConfirm() {
  return useContext(FeedbackContext).confirm;
}
