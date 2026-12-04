import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

/* Theme preference: "light" | "dark" | "system", persisted per device.
   The resolved theme is written to <html data-theme> (see public/theme-init.js
   for the pre-paint copy of this logic). */

const KEY = "mm_theme";
const ThemeContext = createContext(null);

function readPref() {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch {
    /* storage blocked */
  }
  return "system";
}

const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

export function ThemeProvider({ children }) {
  const [pref, setPrefState] = useState(readPref);
  const [systemDark, setSystemDark] = useState(() => Boolean(media()?.matches));

  useEffect(() => {
    const mq = media();
    if (!mq) return;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolved = pref === "system" ? (systemDark ? "dark" : "light") : pref;
  // the most recent choice, ahead of React state while a fade is running,
  // so rapid toggles never read a stale theme
  const latest = useRef(pref);

  // layout effect: the attribute follows state before paint, including
  // inside a view transition's flushSync, so state is the single source
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#000000" : "#ffffff");
  }, [resolved]);

  const value = useMemo(() => {
    const resolve = (p) => (p === "system" ? (systemDark ? "dark" : "light") : p);

    /* Switch with a short cross-fade instead of a hard brightness jump
       (Apple: ease dark<->light changes). Uses the View Transitions API
       where available; otherwise, or under reduced motion, it just swaps. */
    function apply(nextPref) {
      const changesLook = resolve(nextPref) !== resolve(latest.current);
      latest.current = nextPref;
      try {
        localStorage.setItem(KEY, nextPref);
      } catch {
        /* storage blocked */
      }
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (!changesLook || reduce || !document.startViewTransition) {
        setPrefState(nextPref);
        return;
      }
      const vt = document.startViewTransition(() => {
        flushSync(() => setPrefState(latest.current));
      });
      // a second toggle mid-fade skips the first transition: that is fine
      vt.ready?.catch(() => {});
      vt.finished?.catch(() => {});
    }
    return {
      pref,
      resolved,
      setPref: apply,
      toggle: () => apply(resolve(latest.current) === "dark" ? "light" : "dark"),
    };
  }, [pref, resolved, systemDark]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
