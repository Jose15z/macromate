/* Shared facial features. Every creature gets the same expressive range;
   what makes them different is where and how large the features sit. */

const INK = "#3b2f3a";

export function Eye({ x, y, r = 5, mood }) {
  if (mood === "sleeping")
    return <path d={`M${x - r} ${y} q${r} ${r * 0.9} ${r * 2} 0`} className="ink" />;
  if (mood === "happy" || mood === "eating")
    return <path d={`M${x - r} ${y + 1} q${r} ${-r * 1.5} ${r * 2} 0`} className="ink" />;
  return (
    <g className="c-eye" style={{ transformOrigin: `${x}px ${y}px` }}>
      <ellipse cx={x} cy={y} rx={r * 0.86} ry={r * 1.08} fill={INK} />
      <ellipse cx={x} cy={y + r * 0.5} rx={r * 0.55} ry={r * 0.4} fill="#7a5f73" opacity=".7" />
      <circle cx={x - r * 0.26} cy={y - r * 0.42} r={r * 0.36} fill="#fff" />
      <circle cx={x + r * 0.32} cy={y + r * 0.3} r={r * 0.16} fill="#fff" />
    </g>
  );
}

export function Mouth({ x, y, w = 7, mood }) {
  if (mood === "eating")
    return <ellipse className="c-chew" style={{ transformOrigin: `${x}px ${y + 2}px` }} cx={x} cy={y + 2} rx={w * 0.55} ry={w * 0.45} fill="#a4495a" />;
  if (mood === "happy")
    return (
      <g>
        <path d={`M${x - w * 0.8} ${y} q${w * 0.8} ${w * 1.7} ${w * 1.6} 0 z`} fill="#a4495a" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d={`M${x - w * 0.36} ${y + w * 0.56} q${w * 0.36} ${-w * 0.3} ${w * 0.72} 0 q${-w * 0.36} ${w * 0.4} ${-w * 0.72} 0z`} fill="#f29aa0" />
      </g>
    );
  if (mood === "sleeping") return <ellipse cx={x} cy={y + 1} rx={w * 0.22} ry={w * 0.28} fill="#8d4a5a" />;
  return <path d={`M${x - w * 0.8} ${y} q${w * 0.4} ${w * 0.6} ${w * 0.8} 0 q${w * 0.4} ${w * 0.6} ${w * 0.8} 0`} className="ink" />;
}

export function Face({ x, y, gap = 20, r = 5, mood, cheek = "#f6a5a0", mouthY = 8, w = 7, nose }) {
  return (
    <g>
      <ellipse cx={x - gap * 0.92} cy={y + r * 1.5} rx={r * 1.05} ry={r * 0.68} fill={cheek} opacity=".62" />
      <ellipse cx={x + gap * 0.92} cy={y + r * 1.5} rx={r * 1.05} ry={r * 0.68} fill={cheek} opacity=".62" />
      <Eye x={x - gap / 2} y={y} r={r} mood={mood} />
      <Eye x={x + gap / 2} y={y} r={r} mood={mood} />
      {nose}
      <Mouth x={x} y={y + mouthY} w={w} mood={mood} />
    </g>
  );
}
