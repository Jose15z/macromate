import { Face } from "../face";

/* Velvet moth: wings patterned with keyholes, plume antennae, fluffy ruff. */
export default function Dusk({ p, mood }) {
  const wing = "M72 78 C46 38 10 34 4 58 C0 76 18 88 40 90 C20 94 14 112 26 122 C42 130 64 112 74 94Z";
  const Wing = () => (
    <>
      <path d={wing} fill={p.wing} stroke={p.wingDark} strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 60 C22 50 38 50 38 60 C38 66 34 68 34 76 C32 80 28 80 26 76 C26 68 22 66 22 60Z" fill={p.glow} />
      <path d="M34 104 C36 98 46 98 46 104 C46 112 34 112 34 104Z" fill={p.glow} opacity=".8" />
      <path d="M10 64 q4 10 14 14 M24 118 q8 2 14 -2" className="fur" stroke={p.wingDark} />
    </>
  );
  return (
    <>
      <g className="c-wing-l" style={{ transformOrigin: "74px 86px" }}><Wing /></g>
      <g transform="translate(160 0) scale(-1 1)"><g className="c-wing-l" style={{ transformOrigin: "74px 86px" }}><Wing /></g></g>
      <g className="c-body">
        <path d="M80 78 C62 78 56 94 58 110 C60 124 70 132 80 132 C90 132 100 124 102 110 C104 94 98 78 80 78Z" fill={p.body} />
        <path d="M61 104 C72 110 88 110 99 104 M63 115 C73 121 87 121 97 115" stroke={p.wingDark} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M66 128 c-6 2 -5 8 2 8 h6 c4 0 4 -6 0 -7z M88 129 c-4 1 -4 7 0 7 h6 c7 0 8 -6 2 -8z" fill={p.shade} />
        <path d="M50 84 C52 74 60 80 64 74 C70 80 76 74 80 80 C84 74 90 80 96 74 C100 80 108 74 110 84 C112 94 104 92 100 97 C94 93 88 99 80 96 C72 99 66 93 60 97 C56 92 48 94 50 84Z" fill={p.belly} />
      </g>
      <g className="c-arm-l"><path d="M62 96 c-7 3 -8 12 -2 14 c5 1 9 -4 8 -10z" fill={p.shade} /></g>
      <g className="c-arm-r"><path d="M98 96 c7 3 8 12 2 14 c-5 1 -9 -4 -8 -10z" fill={p.shade} /></g>
      <g className="c-prop"><path d="M106 108 l14 -16 M118 95 C114 90 118 82 125 84 C131 87 128 96 121 96Z" fill="#dfe3ee" stroke="#aab2c8" strokeWidth="3" strokeLinecap="round" /></g>
      <g className="c-head">
        <g className="c-ear-l"><path d="M66 32 C62 14 48 4 36 6 C38 14 44 16 42 22 C50 20 52 26 50 32 C58 28 62 32 66 38Z" fill={p.wingDark} /></g>
        <g className="c-ear-r"><path d="M94 32 C98 14 112 4 124 6 C122 14 116 16 118 22 C110 20 108 26 110 32 C102 28 98 32 94 38Z" fill={p.wingDark} /></g>
        <path d="M48 56 C46 36 62 26 80 26 C98 26 114 36 112 56 C110 74 96 82 80 82 C64 82 50 74 48 56Z" fill={p.body} />
        <path d="M58 58 C58 46 70 44 80 50 C90 44 102 46 102 58 C102 72 92 78 80 78 C68 78 58 72 58 58Z" fill={p.belly} opacity=".75" />
        <Face x={80} y={56} gap={30} r={7} mood={mood} cheek={p.cheek} mouthY={13} w={6} />
      </g>
    </>
  );
}
