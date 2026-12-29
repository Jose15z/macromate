import { Eye, Face } from "../face";

/* Fraylo: a paramo frailejon. Woolly trunk of old leaves, a rosette of
   silver leaves and yellow flowers. */
export function Fraylo({ p, mood }) {
  const ring = (n, len, y, fill, off = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = -100 + ((i + off) * 200) / (n - 1);
      return <path key={`${y}-${i}`} transform={`translate(80 ${y}) rotate(${a})`} d={`M0 0 C-9 -${len * 0.35} -8 -${len * 0.8} 0 -${len} C8 -${len * 0.8} 9 -${len * 0.35} 0 0Z`} fill={fill} stroke={p.leafDark} strokeWidth="1.2" />;
    });
  return (
    <>
      <g className="c-body">
        <path d="M52 70 C46 88 48 112 54 126 C62 134 98 134 106 126 C112 112 114 88 108 70Z" fill={p.trunk} />
        <path d="M52 84 q5 8 9 0 q5 8 10 0 q5 8 9 0 q5 8 10 0 q5 8 9 0 q5 8 9 0 M50 101 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0 q5 8 10 0 M53 116 q5 7 9 0 q5 7 9 0 q5 7 9 0 q5 7 9 0 q5 7 9 0 q5 7 9 0" className="fur" stroke={p.trunkDark} />
        <path d="M58 126 c-9 1 -10 9 0 9 h12 c5 0 5 -7 0 -8z M90 127 c-5 1 -5 8 0 8 h12 c10 0 9 -8 0 -9z" fill={p.trunkDark} />
      </g>
      <g className="c-arm-l"><path d="M54 88 C40 86 32 94 30 104 C42 108 54 102 58 96Z" fill={p.leaf} stroke={p.leafDark} strokeWidth="1.2" /></g>
      <g className="c-arm-r"><path d="M106 88 C120 86 128 94 130 104 C118 108 106 102 102 96Z" fill={p.leaf} stroke={p.leafDark} strokeWidth="1.2" /></g>
      <g className="c-head">
        <g className="c-mantle">{ring(9, 56, 52, p.leafDark)}{ring(8, 48, 52, p.leaf, 0.1)}</g>
        <path d="M46 58 C46 40 60 32 80 32 C100 32 114 40 114 58 C114 76 100 84 80 84 C60 84 46 76 46 58Z" fill={p.body} />
        <Face x={80} y={57} gap={34} r={5.6} mood={mood} cheek={p.cheek} mouthY={10} />
        <path d="M66 72 C70 80 74 78 80 82 C86 78 90 80 94 72 C96 84 90 92 80 92 C70 92 64 84 66 72Z" fill="#fffaf0" opacity=".9" />
      </g>
      <g className="c-extra">{[[60, 14, -12], [80, 4, 0], [101, 15, 12]].map(([x, y, a], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M0 28 V6" stroke={p.leafDark} strokeWidth="3" strokeLinecap="round" />{[0, 45, 90, 135, 180, 225, 270, 315].map((d) => <path key={d} transform={`rotate(${d})`} d="M0 0 C-4 -4 -3 -10 0 -11 C3 -10 4 -4 0 0Z" fill={p.flower} />)}<circle r="4" fill={p.accent} /></g>
      ))}</g>
    </>
  );
}

/* Kunturi: condor chick with a wool collar and fan wings. */
export function Kunturi({ p, mood }) {
  return (
    <>
      <g className="c-tail"><path d="M62 118 L64 137 L74 131 L80 138 L86 131 L96 137 L98 118Z" fill={p.wingDark} strokeLinejoin="round" stroke={p.wingDark} strokeWidth="3" /></g>
      <g className="c-body">
        <path d="M80 62 C52 62 42 86 44 106 C46 124 62 131 80 131 C98 131 114 124 116 106 C118 86 108 62 80 62Z" fill={p.body} />
        <path d="M80 86 C66 86 60 100 62 112 C64 124 72 128 80 128 C88 128 96 124 98 112 C100 100 94 86 80 86Z" fill={p.belly} />
        <path d="M66 129 l-6 6 m6 -6 v7 m0 -7 l6 6 M94 129 l-6 6 m6 -6 v7 m0 -7 l6 6" stroke={p.beak} strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <g className="c-arm-l"><path d="M52 76 C30 78 20 98 22 126 C27 128 31 125 32 121 C35 127 41 127 42 122 C46 127 52 125 52 119 C60 108 62 92 60 82Z" fill={p.wingDark} /><path d="M52 80 C36 82 29 94 28 108 C38 104 50 104 58 98Z" fill={p.wing} /><path d="M27 110 C36 105 48 106 56 101" stroke={p.collar} strokeWidth="5" fill="none" strokeLinecap="round" /></g>
      <g className="c-arm-r"><path d="M108 76 C130 78 140 98 138 126 C133 128 129 125 128 121 C125 127 119 127 118 122 C114 127 108 125 108 119 C100 108 98 92 100 82Z" fill={p.wingDark} /><path d="M108 80 C124 82 131 94 132 108 C122 104 110 104 102 98Z" fill={p.wing} /><path d="M133 110 C124 105 112 106 104 101" stroke={p.collar} strokeWidth="5" fill="none" strokeLinecap="round" /></g>
      <g className="c-head">
        <path d="M52 48 C52 28 64 18 80 18 C96 18 108 28 108 48 C108 66 96 74 80 74 C64 74 52 66 52 48Z" fill={p.head} />
        <Eye x={66} y={44} r={5.6} mood={mood} /><Eye x={94} y={44} r={5.6} mood={mood} />
        <ellipse cx="58" cy="54" rx="6" ry="4" fill={p.cheek} opacity=".65" /><ellipse cx="102" cy="54" rx="6" ry="4" fill={p.cheek} opacity=".65" />
        <path d="M71 48 C74 41 86 41 89 48 C91 56 86 58 82 64 C80 67 77 64 78 60 C73 59 69 55 71 48Z" fill={p.beak} />
        {(mood === "happy" || mood === "eating") && <path d="M74 60 C75 68 84 69 87 58 C84 62 82 65 80 66 C77 66 76 62 74 60Z" fill="#a4495a" />}
        <path d="M70 20 C64 8 72 0 80 6 C84 -2 96 2 92 14 C90 20 76 24 70 20Z" fill={p.crest} />
      </g>
      <path className="c-mantle" d="M46 74 C44 64 54 62 58 66 C62 58 70 62 74 67 C78 60 86 62 88 67 C94 60 102 60 104 67 C112 62 118 70 113 77 C116 86 106 90 101 85 C97 92 88 90 85 86 C80 93 72 90 70 86 C64 92 56 90 55 84 C47 86 43 80 46 74Z" fill="#fffdf6" stroke={p.collar} strokeWidth="1.8" />
      <path d="M72 92 h16 l-8 12z" fill={p.gold} stroke={p.accent} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  );
}
