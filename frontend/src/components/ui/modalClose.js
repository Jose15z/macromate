import { createContext, useContext } from "react";

/* Lets anything rendered inside a Modal close it *with* its exit animation
   (Escape, backdrop and the × button already do). Falls back to a no-op
   outside a modal. */
export const ModalCloseContext = createContext(() => {});

export function useModalClose() {
  return useContext(ModalCloseContext);
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
