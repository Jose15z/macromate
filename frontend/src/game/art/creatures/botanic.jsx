import { Face } from "../face";

/* Moss hedgehog: layered leaf mantle over a pear body. Grows berries, then
   blossoms and small antler-branches. */
const LEAVES = [
  "M80 40 C64 18 36 24 30 44 C44 40 58 44 70 54Z",
  "M80 40 C96 18 124 24 130 44 C116 40 102 44 90 54Z",
  "M44 40 C22 44 12 66 20 84 C30 74 42 68 56 66Z",
  "M116 40 C138 44 148 66 140 84 C130 74 118 68 104 66Z",
  "M26 74 C10 86 12 108 26 118 C30 106 38 98 50 92Z",
  "M134 74 C150 86 148 108 134 118 C130 106 122 98 110 92Z",
];
export default function Botanic({ p, mood, stage }) {
  return (
    <>
      <g className="c-tail">
        <path d="M30 118 C14 116 8 104 14 96 C22 100 30 106 36 114Z" fill={p.leafDark} />
      </g>
      <g className="c-body">
        <g className="c-mantle">
          {LEAVES.map((d, i) => <path key={i} d={d} fill={i % 2 ? p.leaf : p.leafDark} stroke={p.leafDark} strokeWidth="1.5" strokeLinejoin="round" />)}
          <path d="M80 26 C48 28 26 62 28 98 C30 124 52 130 80 130 C108 130 130 124 132 98 C134 62 112 28 80 26Z" fill={p.leaf} />
          <path d="M46 58 q7 -3 11 4 M103 62 q5 -7 11 -4 M36 84 q7 -2 9 5 M115 89 q3 -7 9 -5 M40 106 q6 -2 8 4 M112 110 q3 -6 8 -4" className="fur" stroke={p.leafDark} />
        </g>
        <path d="M80 54 C58 54 46 74 48 98 C50 120 62 129 80 129 C98 129 110 120 112 98 C114 74 102 54 80 54Z" fill={p.body} />
        <path d="M80 92 C68 92 61 102 63 114 C65 124 72 128 80 128 C88 128 95 124 97 114 C99 102 92 92 80 92Z" fill={p.belly} />
        <path d="M56 124 c-6 4 -4 11 5 11 h8 c6 0 6 -8 0 -10z M92 124 c-6 3 -6 11 0 11 h8 c9 0 11 -7 5 -11z" fill={p.shade} />
      </g>
      <g className="c-arm-l"><path d="M54 92 c-8 2 -11 12 -5 16 c5 3 11 -2 12 -9z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M106 92 c8 2 11 12 5 16 c-5 3 -11 -2 -12 -9z" fill={p.shade} /></g>
      <g className="c-head"><Face x={80} y={77} gap={26} r={5.6} mood={mood} cheek={p.cheek} mouthY={11} nose={<path d="M76 82 q4 -3 8 0 q-1 4 -4 4 q-3 0 -4 -4z" fill={p.accent} />} /></g>
      <g className="c-extra">
        {stage === 1 && <path d="M80 28 C78 16 84 8 96 8 C97 18 92 27 80 28Z M80 28 C80 18 73 12 63 14 C64 23 71 29 80 28Z" fill={p.sprout} stroke={p.leafDark} strokeWidth="1.5" />}
        {stage >= 2 && [[52, 42], [106, 46], [36, 70], [124, 74], [80, 32]].map(([x, y], i) => (
          <g key={i}><path d={`M${x} ${y - 6} q3 -5 7 -5`} className="ink thin" /><path d={`M${x - 6} ${y} c0 -8 12 -8 12 0 c0 8 -12 8 -12 0z`} fill={p.berry} /><path d={`M${x - 3} ${y - 3} q1 -2 3 -2`} stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".8" /></g>
        ))}
        {stage === 3 && (
          <>
            <path d="M62 34 C56 20 60 8 50 -2 M57 14 C50 12 44 14 40 8 M98 34 C104 20 100 8 110 -2 M103 14 C110 12 116 14 120 8" fill="none" stroke="#8a6547" strokeWidth="5" strokeLinecap="round" />
            {[[50, -4], [38, 8], [110, -4], [122, 8], [80, 22]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y}) rotate(${i * 25})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0 C-6 -4 -5 -11 0 -12 C5 -11 6 -4 0 0Z" fill={p.flower} />)}<circle r="3" fill="#f6d779" /></g>
            ))}
          </>
        )}
      </g>
    </>
  );
}
