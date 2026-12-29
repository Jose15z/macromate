import { Face } from "../face";

/* Jerboa: enormous leaf ears, springy feet, lantern-tuft tail. */
export default function Spark({ p, mood, stage }) {
  return (
    <>
      <g className="c-tail">
        <path d="M104 116 C132 124 146 104 134 82 C128 70 138 58 146 60" fill="none" stroke={p.body} strokeWidth="6" strokeLinecap="round" />
        <g className="c-flicker" style={{ transformOrigin: "146px 58px" }}>
          <path d="M146 64 C134 58 136 44 148 36 C146 44 152 44 158 40 C162 52 158 64 146 64Z" fill={p.glow} stroke={p.accent} strokeWidth="1.5" strokeLinejoin="round" />
          {stage === 2 && <path d="M136 56 C124 54 122 42 130 36 C132 44 138 48 142 52Z" fill={p.glow} />}
        </g>
      </g>
      <g className="c-body">
        <path d="M80 74 C60 74 50 90 52 108 C54 122 66 128 80 128 C94 128 106 122 108 108 C110 90 100 74 80 74Z" fill={p.body} />
        <path d="M80 90 C70 90 64 100 66 112 C67 122 73 126 80 126 C87 126 93 122 94 112 C96 100 90 90 80 90Z" fill={p.belly} />
        <path d="M56 114 C44 116 38 126 42 134 C52 137 70 136 72 131 C72 124 66 116 56 114Z M104 114 C116 116 122 126 118 134 C108 137 90 136 88 131 C88 124 94 116 104 114Z" fill={p.shade} />
        {stage === 2 && <path d="M58 86 C66 96 94 96 102 86 C106 92 100 102 92 100 L86 108 L80 101 L74 108 L68 100 C60 102 54 92 58 86Z" fill={p.mane} />}
      </g>
      <g className="c-arm-l"><path d="M66 98 c-5 3 -5 11 1 12 c5 0 7 -5 6 -10z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M94 98 c5 3 5 11 -1 12 c-5 0 -7 -5 -6 -10z" fill={p.shade} /></g>
      <g className="c-head">
        <g className="c-ear-l"><path d="M60 44 C36 38 20 14 28 -4 C48 -4 68 14 72 38Z" fill={p.body} /><path d="M58 36 C44 30 34 14 36 5 C48 8 60 20 64 34Z" fill={p.inner} />{stage === 2 && <path d="M28 -4 C34 -2 40 2 44 6 L34 14 C29 8 27 2 28 -4Z" fill={p.mane} />}</g>
        <g className="c-ear-r"><path d="M100 44 C124 38 140 14 132 -4 C112 -4 92 14 88 38Z" fill={p.body} /><path d="M102 36 C116 30 126 14 124 5 C112 8 100 20 96 34Z" fill={p.inner} />{stage === 2 && <path d="M132 -4 C126 -2 120 2 116 6 L126 14 C131 8 133 2 132 -4Z" fill={p.mane} />}</g>
        <path d="M46 62 C46 42 60 32 80 32 C100 32 114 42 114 62 C114 78 100 86 80 86 C60 86 46 78 46 62Z" fill={p.body} />
        <path d="M66 70 C66 63 73 61 80 64 C87 61 94 63 94 70 C94 80 88 84 80 84 C72 84 66 80 66 70Z" fill={p.belly} />
        <path d="M74 33 l5 9 l-6 1 l7 11 l-1 -9 l6 -1 l-5 -11z" fill={p.glow} />
        <Face x={80} y={60} gap={36} r={6.4} mood={mood} cheek={p.cheek} mouthY={14} w={6} nose={<path d="M77 67 q3 -2 6 0 q-1 3 -3 3 q-2 0 -3 -3z" fill={p.accent} />} />
      </g>
    </>
  );
}
