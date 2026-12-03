import { getLang } from "../../i18n";

/* Lightweight SVG charts that inherit theme tokens. Every chart exposes its
   values through <title> (hover) and an aria-label summary. */

const locale = () => (getLang() === "es" ? "es" : undefined);
const dayLabel = (d, long) =>
  new Date(`${d}T12:00:00`).toLocaleDateString(locale(), long ? { month: "short", day: "numeric" } : { weekday: "narrow" });

/* Daily bars with an optional dashed goal line. */
export function BarChart({ points, goal, color = "var(--accent)", unit = "kcal", height = 180, label, width = 640 }) {
  const W = width;
  const H = height;
  const PAD = { top: 18, right: 4, bottom: 24, left: 4 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const n = points.length || 1;
  const maxY = Math.max(goal ? goal * 1.15 : 0, ...points.map((p) => p.value || 0), 1);
  const slot = innerW / n;
  const barW = Math.min(slot * 0.58, 34);
  const y = (v) => PAD.top + innerH * (1 - v / maxY);
  const showEvery = n <= 10 ? 1 : Math.ceil(n / 6);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={label}>
      <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH} y2={PAD.top + innerH} />
      {goal > 0 && (
        <>
          <line className="chart-goal" x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} />
          <text x={W - PAD.right} y={y(goal) - 5} textAnchor="end" className="chart-label">
            {Math.round(goal).toLocaleString()} {unit}
          </text>
        </>
      )}
      {points.map((p, i) => {
        const v = p.value || 0;
        const x = PAD.left + slot * i + (slot - barW) / 2;
        const h = v > 0 ? Math.max(3, innerH * (v / maxY)) : 0;
        const over = goal > 0 && v > goal * 1.05;
        return (
          <g key={p.date}>
            {v > 0 ? (
              <rect
                className="chart-bar"
                x={x}
                y={PAD.top + innerH - h}
                width={barW}
                height={h}
                rx={Math.min(5, barW / 2)}
                fill={over ? "var(--warning)" : color}
                opacity={p.muted ? 0.45 : 1}
              >
                <title>{`${dayLabel(p.date, true)}: ${Math.round(v).toLocaleString()} ${unit}`}</title>
              </rect>
            ) : (
              <rect x={x} y={PAD.top + innerH - 3} width={barW} height={3} rx={1.5} fill="var(--surface-3)">
                <title>{`${dayLabel(p.date, true)}: —`}</title>
              </rect>
            )}
            {i % showEvery === 0 && (
              <text x={x + barW / 2} y={H - 6} textAnchor="middle" className="chart-label">
                {n <= 10 ? dayLabel(p.date, false) : dayLabel(p.date, true)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/* Line over time; gaps in data are skipped, not drawn as zero. */
export function LineChart({ points, color = "var(--protein)", unit = "", goal, height = 170, label, decimals = 0, width = 640 }) {
  const W = width;
  const H = height;
  const PAD = { top: 18, right: 56, bottom: 24, left: 4 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const valued = points.filter((p) => p.value != null);
  if (valued.length === 0) return null;

  const vals = valued.map((p) => p.value).concat(goal ? [goal] : []);
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  const padY = (max - min) * 0.15 || Math.max(1, max * 0.05);
  min -= padY;
  max += padY;
  const x = (i) => PAD.left + (points.length > 1 ? innerW * (i / (points.length - 1)) : innerW / 2);
  const y = (v) => PAD.top + innerH * (1 - (v - min) / (max - min));
  const fmt = (v) => v.toLocaleString(undefined, { maximumFractionDigits: decimals });

  const idx = points.map((p, i) => ({ ...p, i })).filter((p) => p.value != null);
  const path = idx.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const last = idx[idx.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={label}>
      <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={PAD.top + innerH} y2={PAD.top + innerH} />
      {goal > 0 && (
        <>
          <line className="chart-goal" x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} />
          <text x={W - PAD.right + 6} y={y(goal) + 4} className="chart-label">
            {fmt(goal)} {unit}
          </text>
        </>
      )}
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {idx.map((p) => (
        <circle key={p.date} cx={x(p.i)} cy={y(p.value)} r={idx.length > 20 ? 2.5 : 3.5} fill="var(--surface)" stroke={color} strokeWidth="2">
          <title>{`${dayLabel(p.date, true)}: ${fmt(p.value)} ${unit}`}</title>
        </circle>
      ))}
      <text x={x(last.i) + 8} y={y(last.value) + 4} className="chart-label strong">
        {fmt(last.value)} {unit}
      </text>
      <text x={PAD.left} y={H - 6} className="chart-label">
        {dayLabel(points[0].date, true)}
      </text>
      <text x={W - PAD.right} y={H - 6} textAnchor="end" className="chart-label">
        {dayLabel(points[points.length - 1].date, true)}
      </text>
    </svg>
  );
}

/* Donut of parts of a whole (e.g. energy from protein / carbs / fat). */
export function Donut({ segments, size = 160, stroke = 18, label, children }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const gap = total > 0 && segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;
  let offset = 0;

  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
        {total > 0 &&
          segments.map((s) => {
            const len = (Math.max(0, s.value) / total) * circ;
            const dash = Math.max(0, len - gap);
            const el = (
              <circle
                key={s.label}
                className="ring-progress"
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circ - dash}`}
                strokeDashoffset={-offset}
              >
                <title>{`${s.label}: ${Math.round((s.value / total) * 100)}%`}</title>
              </circle>
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}
