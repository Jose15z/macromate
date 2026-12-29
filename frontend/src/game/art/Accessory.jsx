/* Wearables, drawn around (0,0) and placed on each form's anchor. */
const ART = {
  straw_hat: { at: "head", el: <g><path d="M-42 4 C-30 -6 30 -6 42 4 C30 14 -30 14 -42 4Z" fill="#edcf86" stroke="#c9a253" strokeWidth="1.5" /><path d="M-22 2 C-24 -20 24 -20 22 2 C10 7 -10 7 -22 2Z" fill="#f5dc9b" stroke="#c9a253" strokeWidth="1.5" /><path d="M-23 -2 C-10 4 10 4 23 -2 L22 3 C10 8 -10 8 -22 3Z" fill="#dc7a6c" /></g> },
  scarf: { at: "neck", el: <g><path d="M-34 -6 C-18 6 18 6 34 -6 C38 2 34 8 28 10 C12 16 -12 16 -28 10 C-34 8 -38 2 -34 -6Z" fill="#e2776b" /><path d="M14 8 L24 34 L36 30 L26 6Z" fill="#c95d55" /><path d="M20 22 l12 -4 M-20 4 l-2 7 M-6 7 l-1 7 M8 7 l1 7" stroke="#fbe3c0" strokeWidth="3" /></g> },
  bow: { at: "head", el: <g transform="translate(22 2) rotate(14)"><path d="M0 0 C-12 -16 -26 -12 -22 0 C-26 12 -12 16 0 0Z M0 0 C12 -16 26 -12 22 0 C26 12 12 16 0 0Z" fill="#ef8fa8" stroke="#cf6a88" strokeWidth="1.5" /><ellipse rx="5" ry="6" fill="#cf6a88" /></g> },
  flower_crown: { at: "head", el: <g><path d="M-34 6 C-20 -4 20 -4 34 6" stroke="#6f9d58" strokeWidth="4" fill="none" />{[[-30, 4, "#f6b6c6"], [-16, -1, "#fff"], [0, -3, "#f8d25c"], [16, -1, "#fff"], [30, 4, "#c9b4ec"]].map(([x, y, c], i) => <g key={i} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0 C-5 -3 -4 -8 0 -9 C4 -8 5 -3 0 0Z" fill={c} stroke="#0001" />)}<circle r="2.6" fill="#e8a33d" /></g>)}</g> },
  nightcap: { at: "head", el: <g><path d="M-28 6 C-26 -20 6 -34 34 -18 C44 -12 46 2 42 10 C34 -4 26 -4 26 6Z" fill="#8fa6dc" /><path d="M-30 8 C-14 0 14 0 28 8 C28 14 14 12 0 12 C-14 12 -30 16 -30 8Z" fill="#fff8ea" /><circle cx="42" cy="13" r="6.5" fill="#fff8ea" /><path d="M-8 -14 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#fbe08a" /></g> },
  glasses: { at: "eyes", el: null },
  chef_hat: { at: "head", el: <g><path d="M-22 4 C-22 -8 -38 -10 -32 -24 C-28 -32 -16 -30 -14 -28 C-8 -40 12 -40 16 -28 C26 -32 36 -24 32 -14 C30 -8 22 -8 22 4Z" fill="#fffdf6" stroke="#ded3bd" strokeWidth="1.5" /><path d="M-22 -2 C-8 4 8 4 22 -2 V6 C8 12 -8 12 -22 6Z" fill="#f2e9d6" stroke="#ded3bd" strokeWidth="1.5" /></g> },
  ruana: { at: "neck", el: <g><path d="M-22 -6 C-8 2 8 2 22 -6 L46 30 L4 40 L0 30 L-4 40 L-46 30Z" fill="#c9694f" stroke="#a04f3b" strokeWidth="1.5" strokeLinejoin="round" /><path d="M-39 20 L-3 29 M39 20 L3 29 M-33 10 L-2 18 M33 10 L2 18" stroke="#f6dfa6" strokeWidth="3.5" /></g> },
};

export default function Accessory({ id, anchor }) {
  const item = ART[id];
  if (!item || !anchor) return null;
  if (id === "glasses") {
    const [x, y, gap] = anchor.eyes;
    const r = Math.min(13, gap * 0.36);
    return (
      <g stroke="#5a4640" strokeWidth="2.6" fill="#ffffff44">
        <circle cx={x - gap / 2} cy={y} r={r} /><circle cx={x + gap / 2} cy={y} r={r} />
        <path d={`M${x - gap / 2 + r} ${y - 2} q${gap / 2 - r} -4 ${gap - 2 * r} 0`} fill="none" />
      </g>
    );
  }
  const [x, y, s] = anchor[item.at];
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{item.el}</g>;
}
