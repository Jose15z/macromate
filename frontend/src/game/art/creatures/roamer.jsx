import { Face } from "../face";

/* Armadillo: a banded dome on its back, tall soft ears, a leaf hat that
   never sits straight and a map it is holding upside down. */
export default function Roamer({ p, mood }) {
  return (
    <>
      <g className="c-tail"><path d="M116 118 C134 122 150 116 158 102 C152 104 146 104 140 102 C132 104 124 106 116 106Z" fill={p.shellDark} /><path d="M132 118 l-1 -13 M143 113 l-3 -11" className="fur" stroke={p.shell} /></g>
      <g className="c-body">
        <path d="M24 118 C16 74 42 42 82 42 C124 42 146 76 138 118 C134 132 28 132 24 118Z" fill={p.shell} />
        <path d="M27 100 C30 68 50 48 82 47 C114 48 134 68 137 100 M36 118 C36 84 54 64 82 63 C110 64 128 84 128 118" fill="none" stroke={p.shellDark} strokeWidth="5" strokeLinecap="round" />
        <path d="M44 58 l5 6 M62 47 l3 7 M102 47 l-3 7 M120 58 l-5 6 M29 84 l8 3 M135 84 l-8 3" stroke={p.crumb} strokeWidth="4" strokeLinecap="round" />
        <path d="M50 112 C48 88 62 78 82 78 C102 78 116 88 114 112 C112 128 100 133 82 133 C64 133 52 128 50 112Z" fill={p.belly} />
        <path d="M56 122 c-10 2 -12 13 0 13 h14 c7 0 6 -9 -1 -11z M108 122 c10 2 12 13 0 13 h-14 c-7 0 -6 -9 1 -11z" fill={p.shade} />
        <path d="M58 134.5 v-4 M64 134.5 v-4 M100 134.5 v-4 M106 134.5 v-4" className="ink thin" />
      </g>
      <g className="c-prop">
        <path d="M60 100 l14 -4 l15 5 l15 -5 v20 l-15 5 l-15 -5 l-14 4z" fill={p.map} stroke={p.shellDark} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M74 96 v20 M89 101 v20" stroke={p.shellDark} strokeWidth="1.2" opacity=".5" />
        <path d="M66 114 q6 -8 11 -4 t12 -2" stroke="#d9654f" strokeWidth="2" strokeDasharray="1 4" strokeLinecap="round" fill="none" /><path d="M94 104 l6 6 M100 104 l-6 6" stroke="#d9654f" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <g className="c-arm-l"><path d="M54 96 c-9 5 -7 18 3 18 c8 0 10 -8 7 -15z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M110 96 c9 5 7 18 -3 18 c-8 0 -10 -8 -7 -15z" fill={p.shade} /></g>
      <g className="c-head">
        <g className="c-ear-l"><path d="M58 38 C44 28 40 6 50 0 C62 2 70 18 70 34Z" fill={p.shade} /><path d="M58 30 C51 22 48 10 52 7 C59 10 64 20 64 30Z" fill={p.inner} /></g>
        <g className="c-ear-r"><path d="M106 38 C120 28 124 6 114 0 C102 2 94 18 94 34Z" fill={p.shade} /><path d="M106 30 C113 22 116 10 112 7 C105 10 100 20 100 30Z" fill={p.inner} /></g>
        <path d="M46 56 C44 36 60 26 82 26 C104 26 120 36 118 56 C117 74 102 88 82 88 C62 88 47 74 46 56Z" fill={p.body} />
        <path d="M66 74 C64 62 72 56 82 56 C92 56 100 62 98 74 C96 84 90 87 82 87 C74 87 68 84 66 74Z" fill={p.belly} />
        <Face x={82} y={54} gap={36} r={6.6} mood={mood} cheek={p.cheek} mouthY={21} w={6.5} nose={<path d="M75 65 c1 -5 13 -5 14 0 c0 4 -4 6 -7 6 c-3 0 -7 -2 -7 -6z" fill={p.accent} />} />
      </g>
      <g className="c-extra">
        <path d="M52 36 C56 12 88 2 112 22 C118 28 116 33 108 32 C90 26 72 28 60 40 C54 43 51 41 52 36Z" fill={p.leaf} />
        <path d="M60 34 C76 20 94 18 108 26 M78 24 l-5 -7 M92 20 l-1 -7" stroke={p.leafDark} strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M112 24 C118 18 122 18 126 20" stroke={p.leafDark} strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>
    </>
  );
}
