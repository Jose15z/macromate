import { Face } from "../face";

/* Capybara: a loaf-shaped body, blunt muzzle, tiny round ears. */
export default function Chiguilo({ p, mood }) {
  return (
    <>
      <g className="c-body">
        <path d="M16 118 C6 92 14 58 40 44 C62 33 104 34 124 48 C146 63 150 96 140 118 C132 133 28 134 16 118Z" fill={p.body} />
        <path d="M34 126 C24 104 34 80 60 74 C88 68 118 78 122 102 C124 116 120 124 114 127 C90 132 56 132 34 126Z" fill={p.belly} />
        <path d="M22 84 q5 -5 6 -11 M20 97 q6 -4 8 -11 M137 82 q-4 -4 -5 -10 M139 96 q-6 -4 -7 -10" className="fur" stroke={p.shade} />
        <path d="M30 122 c-7 6 -4 13 7 13 h13 c7 0 7 -9 0 -13z M108 122 c-7 4 -7 13 0 13 h13 c11 0 14 -7 7 -13z" fill={p.shade} />
        <path d="M37 134 v-4 M43 134.5 v-4 M116 134.5 v-4 M122 134 v-4" className="ink thin" />
      </g>
      <g className="c-arm-l"><path d="M42 88 c-10 4 -13 16 -5 21 c7 4 14 -3 15 -12z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M116 88 c10 4 13 16 5 21 c-7 4 -14 -3 -15 -12z" fill={p.shade} /></g>
      <g className="c-head">
        <g className="c-ear-l"><path d="M47 30 c-9 -3 -14 -15 -5 -18 c8 -2 14 5 14 13z" fill={p.shade} /><path d="M47 25 c-4 -2 -6 -8 -2 -9 c4 0 6 4 6 7z" fill={p.cheek} /></g>
        <g className="c-ear-r"><path d="M109 30 c9 -3 14 -15 5 -18 c-8 -2 -14 5 -14 13z" fill={p.shade} /><path d="M109 25 c4 -2 6 -8 2 -9 c-4 0 -6 4 -6 7z" fill={p.cheek} /></g>
        <path d="M38 50 C36 26 56 16 78 16 C100 16 120 26 118 50 C117 72 102 82 78 82 C54 82 39 72 38 50Z" fill={p.body} />
        <path d="M55 60 C55 48 66 45 78 45 C90 45 101 48 101 60 C101 73 91 78 78 78 C65 78 55 73 55 60Z" fill={p.belly} />
        <path d="M70 16 q3 -6 8 -7 q-1 4 1 5 q4 -4 9 -3 q-4 2 -4 6" fill={p.shade} />
        <Face x={78} y={46} gap={46} r={5.4} mood={mood} cheek={p.cheek} mouthY={19} w={8}
          nose={<path d="M69 54 c2 -4 16 -4 18 0 c1 4 -5 7 -9 7 c-4 0 -10 -3 -9 -7z" fill={p.accent} />} />
      </g>
      <g className="c-extra">
        <path d="M71 12 c-2 -9 5 -14 13 -11 c7 3 6 12 -1 14 c-5 1 -10 0 -12 -3z" fill="#f2a24a" />
        <path d="M82 2 c2 -6 9 -7 13 -4 c-2 5 -8 7 -13 4z" fill="#7fb069" />
        <path d="M75 8 q2 -3 5 -3" stroke="#ffd39b" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    </>
  );
}
