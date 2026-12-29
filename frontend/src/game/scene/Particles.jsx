import { useEffect, useRef } from "react";
import { useMotion } from "../useMotion";

/* Weather and ambience on one small canvas. Runs at 30 fps, halves its
   resolution, and stops entirely when the tab or the camp is not visible. */
const KINDS = {
  rain: { n: 70, make: (w, h) => ({ x: Math.random() * w, y: Math.random() * h, v: 7 + Math.random() * 4 }), step: (p, w, h) => { p.y += p.v; p.x -= 1.2; if (p.y > h) { p.y = -8; p.x = Math.random() * (w + 60); } }, draw: (c, p) => { c.strokeStyle = "rgba(205,228,245,.65)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - 1.6, p.y + 8); c.stroke(); } },
  petals: { n: 12, make: (w, h) => ({ x: Math.random() * w, y: Math.random() * h, a: Math.random() * 6, c: ["#fbd3dc", "#fff", "#f8e29a"][Math.floor(Math.random() * 3)] }), step: (p, w, h) => { p.a += 0.03; p.x += 0.5 + Math.sin(p.a) * 0.5; p.y += 0.4; if (p.y > h || p.x > w) { p.x = Math.random() * w * 0.8 - 20; p.y = -6; } }, draw: (c, p) => { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.c; c.beginPath(); c.ellipse(0, 0, 3.4, 1.9, 0, 0, 7); c.fill(); c.restore(); } },
  breeze: { n: 22, make: (w, h) => ({ x: Math.random() * w, y: Math.random() * h, a: Math.random() * 6, c: ["#a9cf7e", "#f0c678", "#fbd3dc"][Math.floor(Math.random() * 3)] }), step: (p, w, h) => { p.a += 0.08; p.x += 2.6; p.y += Math.sin(p.a) * 0.9 + 0.3; if (p.x > w || p.y > h) { p.x = -10; p.y = Math.random() * h * 0.8; } }, draw: (c, p) => KINDS.petals.draw(c, p) },
  mist: { n: 5, make: (w, h) => ({ x: Math.random() * w, y: h * (0.45 + Math.random() * 0.4), r: 60 + Math.random() * 60 }), step: (p, w) => { p.x += 0.22; if (p.x - p.r * 2 > w) p.x = -p.r * 2; }, draw: (c, p) => { c.fillStyle = "rgba(245,248,252,.13)"; c.beginPath(); c.ellipse(p.x, p.y, p.r * 2, p.r * 0.34, 0, 0, 7); c.fill(); } },
  fireflies: { n: 16, make: (w, h) => ({ x: Math.random() * w, y: h * (0.4 + Math.random() * 0.55), a: Math.random() * 6 }), step: (p) => { p.a += 0.035; p.x += Math.cos(p.a * 0.7) * 0.5; p.y += Math.sin(p.a) * 0.35; }, draw: (c, p) => { const g = (Math.sin(p.a * 1.7) + 1) / 2; c.fillStyle = `rgba(255,240,150,${0.18 * g})`; c.beginPath(); c.arc(p.x, p.y, 6, 0, 7); c.fill(); c.fillStyle = `rgba(255,247,190,${0.3 + 0.7 * g})`; c.beginPath(); c.arc(p.x, p.y, 1.6, 0, 7); c.fill(); } },
};

export default function Particles({ kinds }) {
  const ref = useRef(null);
  const { reduced, visible } = useMotion(ref);
  const key = kinds.join();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduced || !visible) return;
    const ctx = canvas.getContext("2d");
    const w = (canvas.width = Math.max(1, canvas.clientWidth / 1.5));
    const h = (canvas.height = Math.max(1, canvas.clientHeight / 1.5));
    const sets = key.split(",").filter((k) => KINDS[k]).map((k) => [KINDS[k], Array.from({ length: KINDS[k].n }, () => KINDS[k].make(w, h))]);
    let raf, last = 0;
    const tick = (t) => {
      raf = requestAnimationFrame(tick);
      if (t - last < 32) return;
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const [kind, items] of sets) for (const p of items) { kind.step(p, w, h); kind.draw(ctx, p); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, reduced, visible]);
  return <canvas ref={ref} className="particles" aria-hidden="true" />;
}
