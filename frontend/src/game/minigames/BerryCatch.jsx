import { useEffect, useRef, useState } from "react";
import { useT } from "../../i18n";
import Creature from "../art/Creature";
import Ingredient from "../art/Ingredient";
import { play } from "../sound";
import { useMotion } from "../useMotion";
import { DURATION, dropAt, isCaught } from "./logic";

const KINDS = ["strawberry", "apple", "blueberry", "mango", "tomato"];

/* Falling fruit, one basket. Positions are percentages of the field. */
export default function BerryCatch({ onEnd }) {
  const { t } = useT();
  const field = useRef(null);
  const basket = useRef(null);
  const x = useRef(50);
  const { reduced, visible } = useMotion(field);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(DURATION);
  const [fruit, setFruit] = useState([]);
  const game = useRef({ time: 0, next: 0, id: 0, list: [], score: 0 });
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);

  const move = (value) => {
    x.current = Math.max(8, Math.min(92, value));
    if (basket.current) basket.current.style.left = `${x.current}%`;
  };
  useEffect(() => {
    field.current.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (!visible) return; // paused while hidden
    let raf, last = performance.now();
    const tick = (now) => {
      const g = game.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.time += dt;
      g.next -= dt;
      if (g.next <= 0 && g.time < DURATION - 2) {
        g.list.push({ id: g.id++, x: 10 + Math.random() * 80, y: -8, kind: KINDS[g.id % KINDS.length] });
        g.next = reduced ? 1.6 : 0.95;
      }
      const keep = [];
      for (const f of g.list) {
        f.y = dropAt(f.y, dt, reduced);
        if (isCaught(f, x.current)) {
          g.score += 1;
          setScore(g.score);
          play("tap");
        } else if (f.y < 108) keep.push(f);
      }
      g.list = keep;
      setFruit(keep.map((f) => ({ ...f })));
      setLeft(Math.max(0, Math.ceil(DURATION - g.time)));
      if (g.time >= DURATION) return end.current(g.score);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, reduced]);

  const follow = (e) => {
    const box = field.current.getBoundingClientRect();
    move(((e.clientX - box.left) / box.width) * 100);
  };
  return (
    <div className="mg">
      <p className="mg-hud"><b>{t("mg.score", { n: score })}</b><span className="num">{t("mg.time", { n: left })}</span></p>
      <div ref={field} className="mg-field" tabIndex={0} role="application" aria-label={t("mg.berry_catch.how")} onPointerMove={follow} onPointerDown={follow}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") move(x.current - 9); else if (e.key === "ArrowRight") move(x.current + 9); else return; e.preventDefault(); }}>
        {fruit.map((f) => <span key={f.id} className="mg-fruit" style={{ left: `${f.x}%`, top: `${f.y}%` }}><Ingredient id={f.kind} size={42} /></span>)}
        <span ref={basket} className="mg-basket" style={{ left: "50%" }}><Creature form="chiguilo" size={104} /></span>
      </div>
    </div>
  );
}
