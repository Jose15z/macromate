import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Creature from "../art/Creature";
import Decoration from "../art/Decoration";
import { PACK } from "../packs";
import { useMotion } from "../useMotion";
import { createActor, enter, step } from "./brain";
import Burst, { BURST_FOR } from "./Burst";
import { Garden, Kitchen, SCENES, SLOTS } from "./Habitats";
import Particles from "./Particles";
import { isNight, lightAt, skyAt } from "./sky";
import "./scene.css";

const W = 1000, H = 700;
const COMPANION = { x: 500, y: 492 };
const depth = (y) => 0.84 + ((y - 480) / 180) * 0.26;

const Layer = memo(function Layer({ children, name }) {
  return <svg className={`layer layer-${name}`} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">{children}</svg>;
});

/** The living diorama. Children of the board are placed in board units and
 *  scaled to fit; the camera pans sideways on drag, never endlessly. */
export default function Scene({ habitat = "meadow", hour, weather, season, team = [], placed = [], visitor, gather, labels, onPet, onVisitor, onGather, onKitchen, onSlot, editing = false, still = false }) {
  const root = useRef(null);
  const board = useRef(null);
  const [unit, setUnit] = useState(0);
  const { reduced, visible } = useMotion(root);
  const night = isNight(hour);
  const sky = skyAt(hour);
  const light = lightAt(hour);
  const scene = SCENES[habitat] || SCENES.meadow;
  const { Far, Mid, Ground, Front } = scene;

  useLayoutEffect(() => {
    const el = root.current;
    // fill the frame, but on tall phones keep the garden and the pot in view
    const fit = () => setUnit(Math.max((el.clientWidth * 1.08) / W, Math.min(el.clientHeight / H, el.clientWidth / 520)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pan = usePan(root, board, unit, reduced || editing);
  const companion = team[0];
  const helpers = useMemo(() => team.slice(1, 6), [team]);

  const kinds = [weather === "rain" && "rain", weather === "mist" && "mist", weather === "breeze" && "breeze", night && weather !== "rain" && "fireflies", !night && weather === "sunny" && "petals", season?.particles].filter(Boolean);

  return (
    <div ref={root} className={`scene habitat-${habitat}${night ? " is-night" : ""}${editing ? " is-editing" : ""}`} style={{ "--sky-top": sky.top, "--sky-bottom": sky.bottom, "--shade": sky.shade, "--shade-alpha": sky.shadeAlpha, "--lamps": sky.lamps }} {...pan}>
      <div className="stars" aria-hidden="true" />
      <div ref={board} className="board" style={{ width: W * unit, height: H * unit, visibility: unit ? "visible" : "hidden" }}>
        <Layer name="sky">
          {light.night
            ? <g transform={`translate(${light.x} ${light.y})`}><circle r="62" fill="#fff6c9" opacity=".14" /><path d="M12 -38 C-22 -38 -40 -14 -36 12 C-32 36 -6 46 22 34 C-4 28 -14 8 -12 -8 C-10 -22 0 -32 12 -38Z" fill="#fff3c4" /></g>
            : <g transform={`translate(${light.x} ${light.y})`}><circle r="80" fill="#fff3b8" opacity=".35" /><circle r="42" fill="#ffe08a" /></g>}
          <g className="drift" fill="#fff" opacity={night ? 0.16 : weather === "rain" || weather === "cloudy" ? 0.95 : 0.8}>
            {(weather === "rain" || weather === "cloudy" ? [[150, 120, 1.3], [380, 90, 1], [560, 150, 1.4], [760, 100, 1.2], [900, 170, 1]] : [[330, 130, 0.8], [640, 170, 1], [860, 110, 0.7]]).map(([x, y, s]) => (
              <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M-60 18 C-74 4 -54 -14 -38 -8 C-34 -30 2 -34 12 -14 C28 -24 52 -10 46 6 C62 8 60 22 46 22 H-46 C-54 24 -58 22 -60 18Z" />
            ))}
          </g>
        </Layer>
        <Layer name="far"><Far /></Layer>
        <Layer name="mid"><Mid /></Layer>
        <div className="layer layer-ground">
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><Ground /><Garden />{season && <Garland colors={season.garland} />}</svg>
          <div className="land-shade" />
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><Kitchen /></svg>
          <div className="lamps" />
          {!still && !editing && (
            <>
              {onGather && <SceneButton x={292} y={520} w={130} h={74} unit={unit} label={labels.gather} onClick={onGather}>{gather > 0 && <span className="scene-badge">{gather}</span>}</SceneButton>}
              {onKitchen && <SceneButton x={706} y={486} w={110} h={124} unit={unit} label={labels.kitchen} onClick={onKitchen} />}
            </>
          )}
          {SLOTS.map(([x, y, s], slot) => {
            const item = placed.find((p) => p.slot === slot)?.item;
            const size = 104 * s * unit;
            const style = { left: x * unit - size / 2, top: y * unit - size * 0.93, width: size, height: size, zIndex: Math.round(y) - 1 };
            if (editing) return <button key={slot} type="button" className="slot" style={style} onClick={() => onSlot(slot)} aria-label={labels.slot(slot, item)}>{item ? <Decoration id={item} size={size} /> : <span className="slot-plus" aria-hidden="true">+</span>}</button>;
            return item ? <div key={slot} className="deco" style={style}><Decoration id={item} size={size} /></div> : null;
          })}
          {companion && unit > 0 && <Companion c={companion} unit={unit} night={night} label={labels.pet(companion)} onPet={onPet} still={still} />}
          {unit > 0 && <Helpers list={helpers} unit={unit} night={night} running={!reduced && visible && !editing && !still} labels={labels} onPet={onPet} />}
          {visitor && unit > 0 && !editing && <Visitor visitor={visitor} unit={unit} label={labels.visitor} onClick={onVisitor} />}
        </div>
        <Layer name="front"><Front /></Layer>
        <div className="front-shade" />
      </div>
      <Particles kinds={kinds} />
    </div>
  );
}

const Garland = ({ colors }) => (
  <g><path d="M250 330 Q375 400 500 352 Q625 400 750 330" stroke="#fff6e0" strokeWidth="3" fill="none" />
    {Array.from({ length: 12 }, (_, i) => { const t = (i + 0.5) / 12; const x = 250 + t * 500; const y = 336 + Math.abs(Math.sin(t * 2 * Math.PI)) * 32; return <path key={i} d={`M${x - 8} ${y} h16 l-8 17z`} fill={colors[i % colors.length]} />; })}
  </g>
);

function SceneButton({ x, y, w, h, unit, label, onClick, children }) {
  return (
    <button type="button" className="scene-btn" aria-label={label} onClick={onClick} style={{ left: (x - w / 2) * unit, top: (y - h + 14) * unit, width: w * unit, height: h * unit, zIndex: Math.round(y) - 2 }}>
      {children}
    </button>
  );
}

/* Shows a reaction for a moment, then hands the pose back. */
function useReaction() {
  const [reaction, setReaction] = useState(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const react = useCallback((kind) => {
    clearTimeout(timer.current);
    setReaction({ kind, key: Date.now() });
    timer.current = setTimeout(() => setReaction(null), 1650);
  }, []);
  return [reaction, react];
}
const burstKind = (c) => (Math.random() < 0.5 ? "heart" : BURST_FOR[c.family] || "heart");

function Companion({ c, unit, night, label, onPet, still }) {
  const [reaction, react] = useReaction();
  const [drowsy, setDrowsy] = useState(true);
  // by day it naps and wakes in long turns; by night it just sleeps
  useEffect(() => {
    if (night || still) return;
    const id = setInterval(() => setDrowsy((v) => !v), 16_000);
    return () => clearInterval(id);
  }, [night, still]);
  const base = night || drowsy ? "sleeping" : "idle";
  const [pose, setPose] = useState(base);
  const prev = useRef(base);
  useEffect(() => {
    if (prev.current === "sleeping" && base === "idle") {
      setPose("waking");
      const id = setTimeout(() => setPose("idle"), 1400);
      prev.current = base;
      return () => clearTimeout(id);
    }
    prev.current = base;
    setPose(base);
  }, [base]);
  const size = 205 * Math.max(1, Math.min(1.24, (PACK[c.look || c.form]?.size || 1) * 0.72)) * unit;
  return (
    <button type="button" className="actor companion" aria-label={label} style={{ width: size, height: size * 0.957, transform: `translate(${COMPANION.x * unit - size / 2}px, ${COMPANION.y * unit - size * 0.94}px)`, zIndex: COMPANION.y }} onClick={() => { react(burstKind(c)); onPet?.(c); }}>
      <Creature form={c.look || c.form} aurora={c.aurora} accessory={c.accessory} pose={reaction ? "happy" : pose} size={size} />
      {reaction && <Burst key={reaction.key} kind={reaction.kind} n={10} />}
    </button>
  );
}

function Helpers({ list, unit, night, running, labels, onPet }) {
  const actors = useRef([]);
  const nodes = useRef({});
  const [poses, setPoses] = useState({});
  const ids = list.map((c) => c.id).join();

  useMemo(() => {
    const old = Object.fromEntries(actors.current.map((a) => [a.id, a]));
    actors.current = ids ? ids.split(",").map((id, i) => old[id] || createActor(id, i, { night })) : [];
  }, [ids, night]);

  const place = useCallback((a) => {
    const el = nodes.current[a.id];
    if (!el) return;
    const s = depth(a.y);
    el.style.transform = `translate(${a.x * unit - el.offsetWidth / 2}px, ${a.y * unit - el.offsetHeight * 0.94}px) scale(${s})`;
    el.style.zIndex = Math.round(a.y);
    el.style.setProperty("--face", a.facing);
  }, [unit]);

  useLayoutEffect(() => {
    actors.current.forEach(place);
    setPoses(Object.fromEntries(actors.current.map((a) => [a.id, a.pose])));
  }, [ids, place]);

  useEffect(() => {
    if (!running) return;
    let raf, last = performance.now();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      for (const a of actors.current) {
        const changed = step(a, dt, { night, others: actors.current });
        if (changed || a.pose === "walking") place(a);
        if (changed) setPoses((p) => ({ ...p, [a.id]: a.pose }));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, night, place]);

  return list.map((c, i) => (
    <Helper key={c.id} c={c} seed={i * 5 + 3} pose={poses[c.id] || "idle"} unit={unit} label={labels.pet(c)}
      nodeRef={(el) => { nodes.current[c.id] = el; }}
      onPet={() => {
        const a = actors.current.find((x) => x.id === c.id);
        if (a) { enter(a, "happy"); setPoses((p) => ({ ...p, [c.id]: "happy" })); }
        onPet?.(c);
      }} />
  ));
}

function Helper({ c, seed, pose, unit, label, nodeRef, onPet }) {
  const [reaction, react] = useReaction();
  const size = 116 * (PACK[c.look || c.form]?.size || 1) * unit;
  return (
    <button ref={nodeRef} type="button" className="actor" aria-label={label} style={{ width: size, height: size * 0.957 }} onClick={() => { react(burstKind(c)); onPet(); }}>
      <span className="facing"><Creature form={c.look || c.form} aurora={c.aurora} accessory={c.accessory} pose={reaction ? "happy" : pose} size={size} seed={seed} /></span>
      {reaction && <Burst key={reaction.key} kind={reaction.kind} />}
    </button>
  );
}

function Visitor({ visitor, unit, label, onClick }) {
  const size = 122 * unit;
  return (
    <button type="button" className="actor visitor" aria-label={label} onClick={onClick} style={{ width: size, height: size * 0.957, transform: `translate(${600 * unit - size / 2}px, ${622 * unit - size * 0.94}px)`, zIndex: 622 }}>
      <Creature form={visitor.creature} pose="waving" size={size} silhouette={visitor.is_new} seed={9} />
      <span className="visitor-mark" aria-hidden="true">!</span>
    </button>
  );
}

/* Camera: drag sideways on touch, drift with the pointer on desktop. Layers
   move at different speeds through one custom property on the board. */
function usePan(root, board, unit, off) {
  const cam = useRef({ x: 0, drag: null, moved: false });
  const max = useCallback(() => Math.max(0, ((board.current?.offsetWidth || 0) - (root.current?.clientWidth || 0)) / 2 / 1.25), [board, root]);
  const apply = useCallback((x) => {
    const m = max();
    cam.current.x = Math.max(-m, Math.min(m, x));
    board.current?.style.setProperty("--pan", `${cam.current.x}px`);
  }, [board, max]);
  useEffect(() => apply(0), [apply, unit]);
  if (off) return {};
  return {
    onPointerDown: (e) => { cam.current.drag = { x: e.clientX, from: cam.current.x }; cam.current.moved = false; },
    onPointerMove: (e) => {
      const { drag } = cam.current;
      if (drag && e.buttons) {
        if (Math.abs(e.clientX - drag.x) > 6) cam.current.moved = true;
        if (cam.current.moved) apply(drag.from + (e.clientX - drag.x));
      } else if (e.pointerType === "mouse") {
        const box = root.current.getBoundingClientRect();
        const m = Math.min(max(), 60);
        apply(-((e.clientX - box.left) / box.width - 0.5) * 2 * m);
      }
    },
    onPointerUp: () => { cam.current.drag = null; },
    onPointerCancel: () => { cam.current.drag = null; },
    // a drag that ends on a creature is not a tap on it
    onClickCapture: (e) => { if (cam.current.moved) { e.stopPropagation(); e.preventDefault(); cam.current.moved = false; } },
  };
}
