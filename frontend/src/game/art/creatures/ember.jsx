import { Face } from "../face";

/* Armadillo with a bread-crust shell; the flame tuft grows with age. */
const flame = "M80 26 C66 18 70 4 80 -8 C82 0 90 2 91 12 C95 9 95 5 94 2 C102 10 100 24 88 27Z";
export default function Ember({ p, mood, stage }) {
  return (
    <>
      <g className="c-tail">
        <path d="M122 112 C140 114 152 104 150 90 C148 82 140 84 140 92 C140 100 130 102 118 100Z" fill={p.shell} />
        <path d="M130 111 l3 -9 M139 107 l0 -8" stroke={p.shellDark} strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="c-body">
        <path d="M26 112 C16 78 38 40 80 40 C122 40 144 78 134 112 C126 126 34 126 26 112Z" fill={p.shell} />
        <path d="M34 82 C52 66 108 66 126 82 M28 99 C50 84 110 84 132 99 M46 60 C62 50 98 50 114 60" fill="none" stroke={p.shellDark} strokeWidth="4" strokeLinecap="round" />
        <path d="M58 46 q5 -3 10 -4 M44 66 q3 -4 7 -6" stroke={p.crumb} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M80 64 C58 64 48 82 50 104 C52 122 64 129 80 129 C96 129 108 122 110 104 C112 82 102 64 80 64Z" fill={p.body} />
        <path d="M80 98 C70 98 64 106 66 116 C68 124 74 128 80 128 C86 128 92 124 94 116 C96 106 90 98 80 98Z" fill={p.belly} />
        <path d="M54 122 c-8 3 -7 13 4 13 h10 c6 0 6 -8 0 -11z M92 124 c-6 3 -6 11 0 11 h10 c11 0 12 -10 4 -13z" fill={p.shade} />
        {stage >= 2 && <path d="M30 78 l-13 -8 l5 16z M130 78 l13 -8 l-5 16z M42 56 l-9 -13 l16 5z M118 56 l9 -13 l-16 5z" fill={p.shellDark} stroke={p.shellDark} strokeWidth="3" strokeLinejoin="round" />}
      </g>
      <g className="c-arm-l"><path d="M56 98 c-8 2 -11 12 -5 16 c5 3 11 -2 12 -9z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M104 98 c8 2 11 12 5 16 c-5 3 -11 -2 -12 -9z" fill={p.shade} /></g>
      <g className="c-head">
        <g className="c-ear-l"><path d="M56 42 C44 34 40 16 50 12 C60 14 66 26 66 38Z" fill={p.body} /><path d="M56 34 C50 28 49 20 52 18 C57 20 60 27 60 33Z" fill={p.cheek} /></g>
        <g className="c-ear-r"><path d="M104 42 C116 34 120 16 110 12 C100 14 94 26 94 38Z" fill={p.body} /><path d="M104 34 C110 28 111 20 108 18 C103 20 100 27 100 33Z" fill={p.cheek} /></g>
        <path d="M46 60 C44 38 60 26 80 26 C100 26 116 38 114 60 C112 78 98 88 80 88 C62 88 48 78 46 60Z" fill={p.body} />
        <path d="M54 34 C62 26 98 26 106 34 C104 44 92 42 80 46 C68 42 56 44 54 34Z" fill={p.shell} />
        <Face x={80} y={60} gap={32} r={5.8} mood={mood} cheek={p.cheek} mouthY={13} nose={<path d="M75 66 q5 -4 10 0 q-1 5 -5 5 q-4 0 -5 -5z" fill={p.accent} />} />
      </g>
      <g className="c-extra c-flicker" style={{ transformOrigin: "80px 26px" }}>
        <g transform={stage === 1 ? "translate(24 8) scale(.7)" : stage === 2 ? "" : "translate(-20 -4) scale(1.25)"}>
          <path d={flame} fill="#f4835f" /><path d="M81 25 C74 20 75 12 81 5 C83 11 89 13 88 20 C87 24 84 26 81 25Z" fill="#fbd36b" />
        </g>
      </g>
      {stage === 3 && <path d="M50 88 C62 98 98 98 110 88 C112 98 100 106 80 106 C60 106 48 98 50 88Z" fill={p.scarf} />}
    </>
  );
}
