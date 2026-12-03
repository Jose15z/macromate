import { createContext, useContext, useEffect, useMemo, useState } from "react";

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

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolved === "dark" ? "#000000" : "#ffffff");
  }, [resolved]);

  const value = useMemo(
    () => ({
      pref,
      resolved,
      setPref: (p) => {
        try {
          localStorage.setItem(KEY, p);
        } catch {
          /* storage blocked */
        }
        setPrefState(p);
      },
      toggle: () => {
        const next = resolved === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(KEY, next);
        } catch {
          /* storage blocked */
        }
        setPrefState(next);
      },
    }),
    [pref, resolved]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
