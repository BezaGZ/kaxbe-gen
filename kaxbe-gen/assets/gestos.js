// Gestos para escenas HTML: movimiento con peso, hecho con GSAP y pintado cuadro por cuadro.
// render.py deja gsap.min.js y gestos.js junto a la página; ella solo los carga con <script src>.
//
//   const F = gestos.guion({ foco: gestos.cuerpo({ x: 300, y: 1250 }) }, (g, e) => {
//     g.llegar(e.foco, 0, { x: 540 });
//     g.salto(e.foco, 1.2, { alto: 160 });
//   }, { animo: "jugueton" });
//   window.dibujar = (t, d) => { const e = F(t); svg.innerHTML = `<g transform="${gestos.poner(e.foco)}">...</g>`; };
(() => {
  // vel alarga o acorta los gestos; rebote dice cuánto se pasa antes de asentarse.
  const ANIMOS = {
    jugueton: { vel: 1, rebote: 1 },
    energico: { vel: 0.75, rebote: 1.3 },
    elegante: { vel: 1.5, rebote: 0 },
    serio: { vel: 1.15, rebote: 0.15 },
  };
  const NO_SON_PROPIEDADES = new Set(["duration", "delay", "ease", "stagger", "repeat", "repeatDelay", "yoyo", "overwrite",
    "id", "data", "paused", "immediateRender", "lazy", "startAt", "keyframes", "parent", "runBackwards", "isFromStart", "defaults"]);

  // Remotion pide los cuadros en desorden. Si dos movimientos cambian lo mismo a la vez, el
  // resultado depende de ese orden y el video sale con saltos: mejor detenerse y decir dónde.
  function sinEncimar(tl, nombres) {
    const usos = new Map();
    for (const tw of tl.getChildren(true, true, false)) {
      if (tw.vars.keyframes) throw new Error("gestos: no uses keyframes; encadena movimientos con g.tl");
      let ini = tw.startTime();
      for (let p = tw.parent; p && p !== tl; p = p.parent) ini = p.startTime() + ini / p.timeScale();
      const fin = ini + tw.totalDuration();
      for (const obj of tw.targets())
        for (const prop of Object.keys(tw.vars).filter((k) => !NO_SON_PROPIEDADES.has(k))) {
          const porObj = usos.get(obj) || usos.set(obj, {}).get(obj);
          for (const [a, b] of (porObj[prop] ||= []))
            if (ini < b - 1e-4 && fin > a + 1e-4)
              throw new Error(`gestos: "${nombres.get(obj) || "objeto"}.${prop}" tiene dos movimientos encimados ` +
                `(${a.toFixed(2)}-${b.toFixed(2)} s y ${ini.toFixed(2)}-${fin.toFixed(2)} s); empieza el segundo cuando acabe el primero`);
          porObj[prop].push([ini, fin]);
        }
    }
  }

  const cuerpo = (o = {}) => ({ x: 0, y: 0, sx: 1, sy: 1, rot: 0, cola: 0, susto: 0, paso: 0, ...o });
  // El origen del dibujo va en los pies: así se aplasta contra el suelo.
  const poner = (c, k = 1) => `translate(${c.x} ${c.y}) rotate(${c.rot}) scale(${c.sx * k} ${c.sy * k})`;

  function guion(estado, armar, { animo = "jugueton" } = {}) {
    const { vel, rebote } = ANIMOS[animo] || (() => { throw new Error(`gestos: animo debe ser ${Object.keys(ANIMOS).join(", ")}`); })();
    const tl = gsap.timeline({ paused: true });
    const nombres = new Map(Object.entries(estado).filter(([, v]) => v && typeof v === "object").map(([k, v]) => [v, k]));
    const a = (c, props, t, dur, ease) => tl.to(c, { ...props, duration: dur * vel, ease }, t);
    const pasarse = rebote ? `back.out(${1.7 * rebote})` : "power3.out";
    const g = {
      tl,
      // Cada gesto devuelve el segundo en que termina, para encadenar el siguiente.
      /** Entra o se mueve y se asienta. */
      llegar(c, t, { dur = 0.7, ...props }) { a(c, props, t, dur, pasarse); return t + dur * vel; },
      /** Se agacha, salta, cae y se asienta. x: a dónde cae. La cola llega un poco después. */
      salto(c, t, { alto = 180, x = c.x, dur = 0.55 } = {}) {
        const y = c.y, q = 0.16 * (0.5 + rebote / 2), v = t + 0.18 * vel, cae = v + dur * vel;
        a(c, { sx: 1 + q, sy: 1 - q }, t, 0.18, "power2.out");
        a(c, { sx: 1 - q * 0.6, sy: 1 + q * 0.7 }, v, 0.12, "power2.out");
        a(c, { y: y - alto }, v, dur / 2, "power2.out"); a(c, { y }, v + (dur / 2) * vel, dur / 2, "power2.in");
        if (x !== c.x) a(c, { x }, v, dur, "none");
        a(c, { sx: 1 + q, sy: 1 - q }, cae, 0.08, "power2.out");
        a(c, { sx: 1, sy: 1 }, cae + 0.08 * vel, 0.4, pasarse);
        a(c, { cola: -1 }, v, dur * 0.7, "power2.out"); a(c, { cola: 0 }, v + dur * 0.7 * vel, 0.6, pasarse);
        return cae + 0.48 * vel;
      },
      /** Brinco hacia atrás: ojos (susto 0 a 1), cuerpo estirado y vuelta lenta a la calma. */
      susto(c, t, { atras = -60, queda = 0.6 } = {}) {
        const x = c.x + atras, fin = t + 0.12 * vel + 0.35 * vel;
        a(c, { sx: 1.1, sy: 0.88 }, t, 0.1, "power2.in");
        a(c, { susto: 1 }, t, 0.1, "power4.out");
        a(c, { x, rot: atras < 0 ? -7 : 7 }, t + 0.12 * vel, 0.3, "power4.out");
        a(c, { sx: 0.92, sy: 1.12 }, t + 0.12 * vel, 0.12, "power3.out");
        a(c, { sx: 1, sy: 1 }, t + 0.26 * vel, 0.45, pasarse);
        a(c, { rot: 0 }, fin + queda, 0.5, "power2.inOut"); a(c, { susto: 0 }, fin + queda, 0.5, "power2.inOut");
        return fin + queda + 0.5 * vel;
      },
      /** Camina hasta x. Dibuja las patas con Math.sin(c.paso * Math.PI). */
      caminar(c, t, { x, dur = 2, pasos = 6 }) {
        tl.to(c, { x, paso: c.paso + pasos, duration: dur, ease: "sine.inOut" }, t);
        return t + dur;
      },
      /** Voltea o cambia cualquier valor sin rebote: mirada, luz, cámara. */
      suave(c, t, { dur = 0.5, ...props }) { a(c, props, t, dur, "power2.inOut"); return t + dur * vel; },
    };
    // Los gestos parten de donde quedó el anterior, así que el estado se adelanta mientras se arma.
    const inicio = new Map([...nombres.keys()].map((o) => [o, { ...o }]));
    const real = tl.to.bind(tl);
    tl.to = (obj, vars, pos) => {
      const r = real(obj, vars, pos);
      if (nombres.has(obj)) for (const k of Object.keys(vars)) if (!NO_SON_PROPIEDADES.has(k) && typeof vars[k] === "number") obj[k] = vars[k];
      return r;
    };
    const azar = Math.random;
    Math.random = () => { throw new Error("gestos: sin Math.random(); cada cuadro debe salir igual siempre"); };
    try { armar(g, estado); } finally { Math.random = azar; }
    for (const [o, v] of inicio) for (const k of Object.keys(v)) o[k] = v[k];
    sinEncimar(tl, nombres);
    tl.progress(1).progress(0); // fija el valor inicial de cada movimiento en su orden
    return (t) => { tl.time(Math.min(t, tl.duration())); return estado; };
  }

  window.gestos = { guion, cuerpo, poner, animos: Object.keys(ANIMOS) };
})();
