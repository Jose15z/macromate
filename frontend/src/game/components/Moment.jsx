import Creature from "../art/Creature";

/* A snapshot of one behaviour: a small drawn place and the friend in it. */
const PLACES = {
  tree_nap: ["#a9d985", <g key="a"><path d="M28 118 C34 84 30 60 24 40 H50 C46 62 46 86 56 118Z" fill="#94694a" /><path d="M-10 46 C-20 10 20 -14 48 0 C78 -8 100 20 84 44 C60 60 10 60 -10 46Z" fill="#5f9f55" /><ellipse cx="100" cy="122" rx="76" ry="13" fill="#7cb761" /></g>],
  leaf_rest: ["#cfeedd", <g key="a"><path d="M14 122 C30 88 130 82 156 116 C126 140 46 142 14 122Z" fill="#6fae5c" /><path d="M20 122 C60 110 110 108 150 116" stroke="#4d8a45" strokeWidth="4" fill="none" /></g>],
  deep_sleep: ["#c3cdf0", <g key="a"><path d="M126 22 C110 22 100 34 102 48 C104 60 118 66 130 60 C118 58 112 48 113 40 C114 32 118 26 126 22Z" fill="#fff3c4" /><ellipse cx="80" cy="122" rx="70" ry="15" fill="#e88d74" /><ellipse cx="80" cy="120" rx="62" ry="12" fill="#fbeecb" /></g>],
  butterfly_play: ["#fbe6a2", <g key="a"><ellipse cx="80" cy="126" rx="82" ry="15" fill="#a9d985" />{[[24, 34, "#f08a9b"], [136, 24, "#8fb0e8"], [140, 72, "#f4a45f"]].map(([x, y, c]) => <path key={x} transform={`translate(${x} ${y})`} d="M0 0 C-4 -12 -16 -10 -12 0 C-14 8 -4 8 0 2 C4 8 14 8 12 0 C16 -10 4 -12 0 0Z" fill={c} />)}</g>],
  stargazing: ["#3f4a86", <g key="a">{[[20, 26], [50, 10], [92, 18], [134, 12], [146, 50], [12, 64]].map(([x, y]) => <path key={x} d={`M${x} ${y - 6} q1 5 6 6 q-5 1 -6 6 q-1 -5 -6 -6 q5 -1 6 -6z`} fill="#fff3c4" />)}<path d="M-20 124 C20 100 130 100 180 124 V160 H-20Z" fill="#4f7766" /></g>],
  river_bath: ["#cdeaf6", <g key="a"><path d="M-20 112 C30 100 130 100 180 112 V160 H-20Z" fill="#7cc6dd" /><path d="M10 126 q12 -6 24 0 M116 122 q14 -6 28 0" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" /></g>],
  fire_rest: ["#ffdcc4", <g key="a"><ellipse cx="80" cy="126" rx="82" ry="14" fill="#e6b98c" /><path d="M126 122 C116 102 130 96 130 80 C142 90 154 104 144 122Z" fill="#f4835f" /><path d="M131 122 C126 110 134 106 135 98 C142 106 144 114 140 122Z" fill="#fbd36b" /></g>],
  group_nap: ["#e4daf6", <g key="a"><ellipse cx="80" cy="122" rx="78" ry="15" fill="#f8b9ac" /><ellipse cx="80" cy="120" rx="68" ry="11" fill="#fff3d6" /></g>],
};
const water = <path d="M-20 122 C30 112 130 112 180 122 V160 H-20Z" fill="#7cc6dd" opacity=".85" />;

export default function Moment({ form, behavior, pose, seen, size = 120, companion }) {
  const [bg, art] = PLACES[behavior];
  if (!seen)
    return <span className="moment is-unseen" aria-hidden="true"><svg width="44" height="44" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round"><path d="M5 10 C5 8 6 8 8 8 H11 L13 5 H19 L21 8 H24 C26 8 27 8 27 10 V24 C27 26 26 26 24 26 H8 C6 26 5 26 5 24Z" /><path d="M13.5 14 C14 11.5 18.5 12 18 15 C17.6 16.8 16 16.8 16 18.6 M16 21.6 v.1" /></svg></span>;
  return (
    <span className="moment" style={{ background: bg }} aria-hidden="true">
      <svg className="moment-place" viewBox="0 0 160 140" preserveAspectRatio="xMidYMax slice">{art}</svg>
      <span className="is-still moment-who"><Creature form={form} pose={pose} size={size} />{behavior === "group_nap" && <span className="moment-friend"><Creature form={companion || "mosslet"} pose="sleeping" size={size * 0.55} /></span>}</span>
      {behavior === "river_bath" && <svg className="moment-place" viewBox="0 0 160 140" preserveAspectRatio="xMidYMax slice">{water}</svg>}
    </span>
  );
}
