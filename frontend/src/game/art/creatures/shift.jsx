import { Face } from "../face";

/* Salamander with feathery gills. `route` changes them into petals (sun) or
   crescents (moon), not just their colour. */
const GILLS = { neutral: "M0 0 C-8 -6 -20 -4 -26 -12 C-24 0 -14 8 -2 7Z", sun: "M0 0 C-10 -12 -26 -14 -32 -4 C-26 8 -10 10 0 4Z", moon: "M0 0 C-16 -2 -26 -14 -24 -26 C-14 -20 -4 -14 2 -4Z" };
export default function Shift({ p, mood, route }) {
  const gill = GILLS[route];
  return (
    <>
      <g className="c-tail">
        <path d="M100 118 C128 126 152 116 152 96 C152 82 138 82 134 92 C128 102 114 102 100 98Z" fill={p.body} />
        <path d="M112 100 C124 86 142 76 152 84 C146 88 140 90 136 94 C130 102 120 104 112 100Z" fill={p.gill} opacity=".85" />
      </g>
      <g className="c-body">
        <path d="M80 72 C56 72 46 92 48 110 C50 126 64 131 80 131 C96 131 110 126 112 110 C114 92 104 72 80 72Z" fill={p.body} />
        <path d="M80 88 C68 88 62 100 64 112 C66 124 72 129 80 129 C88 129 94 124 96 112 C98 100 92 88 80 88Z" fill={p.belly} />
        <path d="M54 122 C42 124 40 134 52 135 C62 136 70 134 68 128Z M106 122 C118 124 120 134 108 135 C98 136 90 134 92 128Z" fill={p.shade} />
        {route === "moon" && [[56, 96, 2.6], [104, 100, 3], [54, 108, 1.8], [107, 112, 2]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={p.glow} className="c-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />)}
      </g>
      <g className="c-arm-l"><path d="M58 92 c-10 0 -15 10 -9 15 c6 4 13 -1 14 -8z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M102 92 c10 0 15 10 9 15 c-6 4 -13 -1 -14 -8z" fill={p.shade} /></g>
      <g className="c-head">
        <g className="c-ear-l" fill={p.gill} stroke={p.gillDark} strokeWidth="1.5" strokeLinejoin="round">{[[42, 38, 28], [38, 52, 0], [44, 66, -26]].map(([x, y, a], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${a})`} d={gill} />)}</g>
        <g className="c-ear-r" fill={p.gill} stroke={p.gillDark} strokeWidth="1.5" strokeLinejoin="round">{[[118, 38, -28], [122, 52, 0], [116, 66, 26]].map(([x, y, a], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(-1 1)`} d={gill} />)}</g>
        <path d="M34 54 C32 32 54 22 80 22 C106 22 128 32 126 54 C124 74 104 82 80 82 C56 82 36 74 34 54Z" fill={p.body} />
        <path d="M50 70 C62 80 98 80 110 70 C104 80 92 82 80 82 C68 82 56 80 50 70Z" fill={p.belly} />
        <Face x={80} y={54} gap={50} r={5} mood={mood} cheek={p.cheek} mouthY={9} w={9} />
        {route === "sun" && <path d="M80 22 C70 14 72 4 80 -4 C88 4 90 14 80 22Z M70 25 C58 22 54 12 56 4 C66 8 72 16 74 23Z M90 25 C102 22 106 12 104 4 C94 8 88 16 86 23Z" fill={p.glow} stroke={p.gillDark} strokeWidth="1.5" strokeLinejoin="round" />}
        {route === "moon" && <path d="M72 18 C66 8 74 -4 88 -4 C80 2 80 12 90 16 C84 22 76 22 72 18Z" fill={p.glow} />}
      </g>
    </>
  );
}
