/* A short puff of shapes: hearts, stars, leaves, bubbles or notes. */
const SHAPES = {
  heart: ["M0 6 C-10 -1 -8 -10 -3 -9 C-1 -9 0 -7 0 -6 C0 -7 1 -9 3 -9 C8 -10 10 -1 0 6Z", ["#f08a9b", "#f7b1bd"]],
  star: ["M0 -9 L2.6 -3 L9 -2.4 L4.2 2 L5.6 8.4 L0 5 L-5.6 8.4 L-4.2 2 L-9 -2.4 L-2.6 -3Z", ["#f8d25c", "#fbe8a0"]],
  leaf: ["M0 8 C-8 2 -6 -8 0 -10 C6 -8 8 2 0 8Z", ["#8cc06a", "#b6d98a"]],
  bubble: ["M-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0", ["#a9dff0", "#d5f1f8"]],
  note: ["M-4 6 a3.5 3 0 1 0 3 -3 V-8 L6 -6 V-2 L1 -4 V6", ["#b59be0", "#8fb0e8"]],
};
export const BURST_FOR = { botanic: "leaf", ember: "star", tide: "bubble", melody: "note", spark: "star", dusk: "star" };

export default function Burst({ kind = "heart", n = 8 }) {
  const [d, colors] = SHAPES[kind];
  return (
    <svg className="burst" viewBox="-60 -60 120 120" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const r = 34 + (i % 3) * 9;
        return <path key={i} d={d} fill={colors[i % 2]} style={{ "--dx": `${Math.cos(a) * r}px`, "--dy": `${Math.sin(a) * r - 14}px`, animationDelay: `${(i % 4) * 40}ms` }} />;
      })}
    </svg>
  );
}
