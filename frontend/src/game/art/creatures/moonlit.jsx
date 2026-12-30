import { Face } from "../face";

/* Opossum: heart-shaped pale face, big petal ears, a leaf worn as a cape
   and a long ringed tail that carries its own berry basket. */
export default function Moonlit({ p, mood }) {
  return (
    <>
      <g className="c-tail">
        <path d="M108 122 C140 128 158 106 146 84 C140 72 124 74 126 86 C127 94 136 94 137 88" fill="none" stroke={p.tail} strokeWidth="7" strokeLinecap="round" />
        <path d="M124 119 l3 8 M138 111 l7 5 M144 98 l8 0 M141 82 l6 -5" stroke={p.tailDark} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M120 88 h28 l-4 17 h-20z" fill="#d9a566" stroke="#a8743c" strokeWidth="1.8" strokeLinejoin="round" /><path d="M123 95 h22" stroke="#a8743c" strokeWidth="1.8" />
        <circle cx="127" cy="86" r="5" fill={p.berry} /><circle cx="135" cy="83" r="5.4" fill={p.berry} /><circle cx="142" cy="87" r="4.6" fill={p.berry} /><path d="M133 80 q2 -2 4 0" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".7" />
      </g>
      <g className="c-body">
        <path d="M80 72 C54 72 44 92 44 110 C44 126 60 132 80 132 C100 132 116 126 116 110 C116 92 106 72 80 72Z" fill={p.body} />
        <path d="M80 86 C68 86 62 98 63 111 C64 123 71 128 80 128 C89 128 96 123 97 111 C98 98 92 86 80 86Z" fill={p.belly} />
        <path d="M54 124 c-9 2 -10 11 1 11 h13 c6 0 5 -8 -1 -9z M106 124 c9 2 10 11 -1 11 h-13 c-6 0 -5 -8 1 -9z" fill={p.paw} />
      </g>
      <g className="c-wear-own">
        <path d="M44 88 C30 102 26 120 34 130 C42 126 50 118 58 96 C66 90 94 90 102 96 C110 118 118 126 126 130 C134 120 130 102 116 88 C104 76 56 76 44 88Z" fill={p.cape} />
        <path d="M44 94 C36 106 34 116 35 126 M116 94 C124 106 126 116 125 126 M52 90 C68 83 92 83 108 90" stroke={p.capeDark} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M80 82 l4 6 l7 1 l-5 5 l1 7 l-7 -3 l-7 3 l1 -7 l-5 -5 l7 -1z" fill={p.glow} />
      </g>
      <g className="c-arm-l"><path d="M56 100 c-7 3 -8 12 -1 14 c6 1 9 -5 8 -11z" fill={p.paw} /></g>
      <g className="c-arm-r"><path d="M104 100 c7 3 8 12 1 14 c-6 1 -9 -5 -8 -11z" fill={p.paw} /></g>
      <g className="c-head">
        <g className="c-ear-l"><path d="M52 38 C32 40 26 18 38 8 C54 4 66 18 66 32Z" fill={p.ear} /><path d="M50 32 C38 32 35 20 42 14 C52 13 58 22 58 30Z" fill={p.inner} /></g>
        <g className="c-ear-r"><path d="M108 38 C128 40 134 18 122 8 C106 4 94 18 94 32Z" fill={p.ear} /><path d="M110 32 C122 32 125 20 118 14 C108 13 102 22 102 30Z" fill={p.inner} /></g>
        <path d="M42 54 C40 32 58 22 80 22 C102 22 120 32 118 54 C116 74 100 84 80 84 C60 84 44 74 42 54Z" fill={p.body} />
        <path d="M80 38 C70 26 48 34 49 54 C50 72 66 82 80 83 C94 82 110 72 111 54 C112 34 90 26 80 38Z" fill={p.mask} />
        <path d="M58 44 C64 40 70 42 72 48 C70 58 62 62 57 58 C54 53 55 48 58 44Z M102 44 C96 40 90 42 88 48 C90 58 98 62 103 58 C106 53 105 48 102 44Z" fill={p.body} opacity=".38" />
        <Face x={80} y={52} gap={32} r={6.2} mood={mood} cheek={p.cheek} mouthY={18} w={7.5} nose={<path d="M74 62 c1 -5 11 -5 12 0 c0 4 -3 6 -6 6 c-3 0 -6 -2 -6 -6z" fill={p.accent} />} />
        <path d="M64 66 l-13 -2 M64 70 l-12 4 M96 66 l13 -2 M96 70 l12 4" className="ink thin" opacity=".35" />
      </g>
      <g className="c-extra"><path d="M76 24 q0 -9 7 -11 q-1 5 2 6 q4 -3 8 -1 q-5 2 -6 7z" fill={p.body} /></g>
    </>
  );
}
