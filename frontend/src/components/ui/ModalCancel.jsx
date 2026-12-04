import { useModalClose } from "./modalClose";

/* A dialog-footer button that closes its Modal with the exit animation. */
export default function ModalCancel({ children, className = "btn ghost", disabled }) {
  const close = useModalClose();
  return (
    <button type="button" className={className} onClick={close} disabled={disabled}>
      {children}
    </button>
  );
}
