import { useEffect, useState } from "react";

const QUALITY_KEY = "mm_quality";
export const readQuality = () => {
  try {
    return localStorage.getItem(QUALITY_KEY) || "auto";
  } catch {
    return "auto";
  }
};
/** Tells the stylesheets; called once at startup and after each change. */
export const applyMotion = () => {
  document.documentElement.dataset.motion = lowPower() ? "reduced" : "full";
};
export function saveQuality(value) {
  try {
    localStorage.setItem(QUALITY_KEY, value);
  } catch {
    /* storage blocked */
  }
  applyMotion();
  window.dispatchEvent(new Event("mm-quality"));
}
/** "light" is chosen by the user, or on phones that report little memory. */
export const lowPower = () => {
  const q = readQuality();
  return q === "light" || (q === "auto" && (navigator.deviceMemory || 8) <= 2);
};
const query = "(prefers-reduced-motion: reduce)";
const isReduced = () => Boolean(window.matchMedia?.(query).matches) || lowPower();

/** Whether to animate: respects the system setting, the quality setting,
 *  tab visibility and whether the element is on screen. */
export function useMotion(ref) {
  const [reduced, setReduced] = useState(isReduced);
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    const sync = () => setReduced(isReduced());
    let onScreen = true;
    const vis = () => setVisible(onScreen && !document.hidden);
    mq?.addEventListener("change", sync);
    window.addEventListener("mm-quality", sync);
    document.addEventListener("visibilitychange", vis);
    const io = ref?.current && new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; vis(); });
    if (io) io.observe(ref.current);
    return () => {
      mq?.removeEventListener("change", sync);
      window.removeEventListener("mm-quality", sync);
      document.removeEventListener("visibilitychange", vis);
      io?.disconnect();
    };
  }, [ref]);
  return { reduced, visible };
}
