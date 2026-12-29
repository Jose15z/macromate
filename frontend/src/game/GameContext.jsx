import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../AuthContext";
import { useToast } from "../components/ui/Feedback";
import { useT } from "../i18n";
import * as gameApi from "./api";
import LevelUp from "./components/LevelUp";
import { play } from "./sound";

const GameContext = createContext(null);
const OFF = { enabled: false, state: null, catalog: null };

/* Holds the camp's state for the whole signed-in area. The server decides
   everything; this only keeps the last answer and shows what changed. */
export function GameProvider({ children }) {
  const { profile } = useAuth();
  const enabled = profile?.prefs?.game !== false;
  const { t, lang } = useT();
  const toast = useToast();
  const [state, setState] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState("");
  const [levelUp, setLevelUp] = useState(null);
  const busy = useRef(new Set());

  const reload = useCallback(async () => {
    setError("");
    try {
      const [s, c] = await Promise.all([gameApi.getState(), catalogOnce()]);
      setCatalog(c);
      setState(s);
      return s;
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (enabled) reload();
  }, [enabled, reload]);

  // coming back to the tab: the hour, the visitors and the basket moved on
  useEffect(() => {
    if (!enabled) return;
    let hiddenAt = 0;
    const onVisible = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 60_000) reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [enabled, reload]);

  /** Run a game action: ignores double taps, stores the new state, announces
   *  rewards. Returns the result, or null when it failed. */
  const act = useCallback(
    async (key, fn, { quiet = false } = {}) => {
      if (busy.current.has(key)) return null;
      busy.current.add(key);
      try {
        const { result, state: next } = await fn();
        setState(next);
        if (result.level_up) setLevelUp(next.level);
        if (!quiet && (result.xp || result.coins)) {
          const parts = [result.xp && `+${result.xp} XP`, result.coins && t("g.plusCoins", { n: result.coins })];
          toast(parts.filter(Boolean).join(" · "));
          if (result.coins) play("coin");
        }
        return result;
      } catch (e) {
        toast.error(e.message);
        return null;
      } finally {
        busy.current.delete(key);
      }
    },
    [t, toast]
  );

  const value = useMemo(() => {
    if (!enabled) return { ...OFF, reload, act };
    const index = (rows) => Object.fromEntries((rows || []).map((r) => [r.id, r]));
    const by = catalog && Object.fromEntries(Object.entries(catalog).map(([k, rows]) => [k, index(rows)]));
    const tr = (v) => (v && typeof v === "object" ? v[lang] ?? v.en : v ?? "");
    const nameOf = (c) => c?.nickname || by?.creatures[c?.form]?.name || "";
    return { enabled, state, catalog, by, error, reload, act, setState, tr, nameOf, ready: Boolean(state?.started && catalog) };
  }, [enabled, state, catalog, error, reload, act, lang]);

  return (
    <GameContext.Provider value={value}>
      {children}
      {levelUp && <LevelUp level={levelUp} onClose={() => setLevelUp(null)} />}
    </GameContext.Provider>
  );
}

let catalogPromise;
function catalogOnce() {
  catalogPromise ||= gameApi.getCatalog().catch((e) => {
    catalogPromise = null;
    throw e;
  });
  return catalogPromise;
}

export const useGame = () => useContext(GameContext) || OFF;
