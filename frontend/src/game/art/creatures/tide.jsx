import { Face } from "../face";

/* Otter: long body, big paddle tail, whiskers. Gains fins, then a scarf of
   living water. */
export default function Tide({ p, mood, stage }) {
  return (
    <>
      <g className="c-tail">
        <path d="M106 116 C128 120 148 108 154 84 C158 68 144 64 138 76 C132 92 122 100 104 100Z" fill={p.shade} />
        <path d="M140 80 q6 0 10 4 M134 92 q6 1 10 6" className="fur" stroke={p.body} />
        {stage >= 2 && <path d="M152 74 C164 66 166 52 158 46 C150 54 144 62 144 70Z" fill={p.fin} />}
      </g>
      <g className="c-body">
        <path d="M80 62 C56 62 44 84 44 106 C44 124 60 131 80 131 C100 131 116 124 116 106 C116 84 104 62 80 62Z" fill={p.body} />
        <path d="M80 74 C66 74 59 90 60 108 C61 122 70 128 80 128 C90 128 99 122 100 108 C101 90 94 74 80 74Z" fill={p.belly} />
        <path d="M52 123 c-10 2 -11 12 1 12 h14 c6 0 5 -8 -1 -10z M94 125 c-6 2 -7 10 -1 10 h14 c12 0 11 -10 1 -12z" fill={p.shade} />
        <path d="M54 134 v-4 M60 134.5 v-4 M100 134.5 v-4 M106 134 v-4" className="ink thin" />
      </g>
      <g className="c-arm-l"><path d="M52 88 C42 94 42 108 52 110 C62 110 66 102 64 94Z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M108 88 C118 94 118 108 108 110 C98 110 94 102 96 94Z" fill={p.shade} /></g>
      <g className="c-prop"><path d="M69 106 C68 97 76 94 83 95 C91 96 94 103 90 109 C86 114 71 114 69 106Z" fill={p.pebble} /><path d="M75 101 q3 -3 7 -2" stroke="#fff" strokeWidth="2" opacity=".7" fill="none" strokeLinecap="round" /></g>
      <g className="c-head">
        <g className="c-ear-l"><path d="M46 38 C36 36 34 22 44 20 C54 19 58 28 56 36Z" fill={p.shade} /></g>
        <g className="c-ear-r"><path d="M114 38 C124 36 126 22 116 20 C106 19 102 28 104 36Z" fill={p.shade} /></g>
        {stage >= 2 && <path d="M42 52 C28 46 20 52 16 62 C26 68 36 68 44 64Z M118 52 C132 46 140 52 144 62 C134 68 124 68 116 64Z" fill={p.fin} stroke={p.finDark} strokeWidth="1.5" />}
        <path d="M40 50 C38 28 58 18 80 18 C102 18 122 28 120 50 C118 72 102 82 80 82 C58 82 42 72 40 50Z" fill={p.body} />
        <path d="M54 62 C54 50 68 46 80 52 C92 46 106 50 106 62 C106 74 94 79 80 79 C66 79 54 74 54 62Z" fill={p.belly} />
        <path d="M54 62 h-12 M55 67 l-11 4 M106 62 h12 M105 67 l11 4" className="ink thin" opacity=".45" />
        <Face x={80} y={47} gap={34} r={6} mood={mood} cheek={p.cheek} mouthY={16} nose={<path d="M73 55 c1 -5 13 -5 14 0 c0 4 -4 6 -7 6 c-3 0 -7 -2 -7 -6z" fill={p.accent} />} />
      </g>
      <g className="c-extra">
        <path d="M80 18 C74 12 76 5 82 -1 C88 5 90 12 84 17Z" fill={p.fin} /><path d="M81 7 q-1 3 0 5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        {stage === 3 && (
          <g className="c-wave">
            <path d="M44 76 C54 68 62 84 80 80 C98 84 106 68 116 76 C122 90 104 96 80 95 C56 96 38 90 44 76Z" fill={p.fin} opacity=".9" />
            <path d="M52 82 q8 -4 14 2 t14 1 t14 -1 t13 -3" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".8" />
            <path d="M108 88 C122 92 122 108 114 116 C108 110 102 102 100 92Z" fill={p.fin} opacity=".85" />
          </g>
        )}
      </g>
    </>
  );
}
