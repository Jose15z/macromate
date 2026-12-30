import { memo } from "react";
import { PACK } from "../packs";
import Accessory from "./Accessory";
import "./creature.css";

/* Which face goes with which pose of the state machine (see scene/brain.js). */
const MOOD = { sleeping: "sleeping", happy: "happy", celebrating: "happy", eating: "eating", playing: "happy", evolving: "sleeping" };

/** One creature. `pose` drives the whole body through CSS; `seed` offsets
 *  timing so two of the same species never move in step. */
function Creature({ form, aurora = false, pose = "idle", accessory, size = 120, seed = 0, silhouette = false, title }) {
  const spec = PACK[form];
  if (!spec) return null;
  const { Art, palette, aurora: rare, anchor, stage, route } = spec;
  const p = aurora ? rare : palette;
  return (
    <svg
      className={`creature pose-${pose}${silhouette ? " is-silhouette" : ""}${aurora ? " is-aurora" : ""}`}
      viewBox="-14 -40 188 180" width={size} height={size * (180 / 188)}
      style={{ "--seed": (seed % 17) / 17 }} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}
    >
      <path className="c-shadow" d="M30 135 C34 126 70 125 104 125 C140 123 172 125 174 131 C172 139 132 141 92 141 C56 141 28 141 30 135Z" />
      <g className="c-root">
        <Art p={p} mood={MOOD[pose] || "calm"} stage={stage} route={route} />
        {accessory && <g className="c-wear"><Accessory id={accessory} anchor={anchor} /></g>}
      </g>
      {pose === "sleeping" && !silhouette && (
        <g className="c-zzz"><path d="M118 18 h10 l-10 11 h10" /><path d="M134 0 h7 l-7 8 h7" /></g>
      )}
      {aurora && !silhouette && (
        <g className="c-sparkles">{[[14, 20], [148, 34], [24, 84], [140, 100]].map(([x, y], i) => <path key={i} style={{ "--i": i }} d={`M${x} ${y - 7} q1.5 5.5 7 7 q-5.5 1.5 -7 7 q-1.5 -5.5 -7 -7 q5.5 -1.5 7 -7z`} />)}</g>
      )}
    </svg>
  );
}

export default memo(Creature);
