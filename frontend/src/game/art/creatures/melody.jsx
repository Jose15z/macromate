import { Eye } from "../face";

/* Songbird shaped like a hand bell; its tail feathers are chimes. */
export default function Melody({ p, mood, stage }) {
  const open = mood === "happy" || mood === "eating";
  return (
    <>
      <g className="c-tail">
        {(stage === 2 ? [-34, -14, 8, 30] : [-8, 12]).map((a, i) => (
          <g key={i} transform={`translate(108 108) rotate(${a + 60})`}><path d={`M0 0 C-7 -${stage * 14 + 8} -5 -${stage * 22 + 10} 0 -${stage * 26 + 12} C5 -${stage * 22 + 10} 7 -${stage * 14 + 8} 0 0Z`} fill={i % 2 ? p.wing : p.accent} /><circle cy={-(stage * 26 + 8)} r="4" fill={p.gold} /></g>
        ))}
      </g>
      <g className="c-body">
        <path d="M66 126 l-3 9 m3 -9 l4 9 m-4 -9 v9 M94 126 l-3 9 m3 -9 l4 9 m-4 -9 v9" stroke={p.beak} strokeWidth="3" strokeLinecap="round" />
        <path d="M80 18 C54 18 46 42 46 64 C46 86 34 96 30 110 C28 122 52 129 80 129 C108 129 132 122 130 110 C126 96 114 86 114 64 C114 42 106 18 80 18Z" fill={p.body} />
        <path d="M80 60 C64 60 58 80 54 98 C50 116 62 124 80 124 C98 124 110 116 106 98 C102 80 96 60 80 60Z" fill={p.belly} />
        <path d="M31 107 C50 118 110 118 129 107 C133 118 118 129 80 129 C42 129 27 118 31 107Z" fill={p.gold} />
        <path d="M70 84 q5 5 10 0 q5 5 10 0 M66 95 q7 6 14 0 q7 6 14 0" className="fur" stroke={p.accent} opacity=".6" />
      </g>
      <g className="c-arm-l"><path d="M48 70 C30 76 22 94 28 108 C42 106 54 92 56 78Z" fill={p.wing} /><path d="M34 100 q8 -4 13 -12 M31 92 q7 -3 12 -10" className="fur" stroke={p.accent} /></g>
      <g className="c-arm-r"><path d="M112 70 C130 76 138 94 132 108 C118 106 106 92 104 78Z" fill={p.wing} /><path d="M126 100 q-8 -4 -13 -12 M129 92 q-7 -3 -12 -10" className="fur" stroke={p.accent} /></g>
      <g className="c-head">
        <ellipse cx="60" cy="54" rx="6" ry="4" fill={p.cheek} opacity=".7" /><ellipse cx="100" cy="54" rx="6" ry="4" fill={p.cheek} opacity=".7" />
        <Eye x={67} y={45} r={5.6} mood={mood} /><Eye x={93} y={45} r={5.6} mood={mood} />
        <path d="M72 51 C76 46 84 46 88 51 C86 57 74 57 72 51Z" fill={p.beak} />
        {open && <path d="M74 55 C77 64 83 64 86 55Z" fill="#a4495a" />}
      </g>
      <g className="c-extra">
        <path d="M80 20 C72 10 76 0 84 -4 C84 4 92 6 92 14 C90 20 84 22 80 20Z" fill={p.wing} />
        {stage === 2 && <path d="M76 20 C62 14 58 2 62 -8 C70 -4 78 6 80 16Z M86 20 C100 16 108 6 106 -4 C96 -2 88 8 84 16Z" fill={p.accent} />}
        <g className="c-chime" style={{ transformOrigin: "80px 126px" }}><path d="M80 126 v6" stroke={p.beak} strokeWidth="2.5" /><path d="M75 135 c0 -6 10 -6 10 0 c0 5 -10 5 -10 0z" fill={p.beak} /></g>
      </g>
    </>
  );
}
