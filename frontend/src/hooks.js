import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "./api";
import { guessMealByHour, shiftDate, todayISO } from "./utils";

export { guessMealByHour };

/* Data hooks shared by the dashboard, diary and nutrition pages. Each returns
   { data, error, loading, reload } and ignores responses for stale inputs. */

function useResource(fetcher, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fetcher, deps);

  const reload = useCallback(
    (opts = {}) => {
      const id = ++seq.current;
      if (!opts.silent) setLoading(true);
      setError("");
      return load()
        .then((d) => {
          if (id === seq.current) setData(d);
          return d;
        })
        .catch((err) => {
          if (id === seq.current) setError(err.message || "Error");
        })
        .finally(() => {
          if (id === seq.current) setLoading(false);
        });
    },
    [load]
  );

  useEffect(() => {
    setData(null);
    reload();
  }, [reload]);

  return { data, error, loading, reload, setData };
}

export function useDay(date) {
  return useResource(() => api.fetchDay(date), [date]);
}

export function useWater(date) {
  return useResource(() => api.getWater(date), [date]);
}

/** Daily totals for the `days` days ending at `end` (inclusive), gaps filled. */
export function useRange(days, end = todayISO()) {
  return useResource(() => {
    const start = shiftDate(end, -(days - 1));
    return api.fetchSummary(start, end).then(({ days: rows }) => {
      const byDate = Object.fromEntries(rows.map((r) => [r.date, r]));
      const out = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = shiftDate(end, -i);
        out.push(byDate[d] || { date: d, kcal: 0, protein: 0, carbs: 0, fat: 0, empty: true });
      }
      return out;
    });
  }, [days, end]);
}

export function computeStreak(dates) {
  const set = new Set(dates);
  let day = todayISO();
  if (!set.has(day)) day = shiftDate(day, -1);
  let streak = 0;
  while (set.has(day)) {
    streak += 1;
    day = shiftDate(day, -1);
  }
  return streak;
}

