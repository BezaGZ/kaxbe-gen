// Piezas para presentar una marca en escenas HTML: el logotipo se construye con líneas y guías.
// render.py deja marca.js junto a la página; ella solo lo carga con <script src>.
//
//   const L = marca.logo(document.getElementById("logo").innerHTML);   // el SVG original, pegado en un <template>
//   window.dibujar = (t, d, golpes) => {
//     svg.innerHTML = L.construir(t / 2.4, { linea: "#EEE6D8", guia: "#3FA66B", ...L.en(960, 540, 420) });
//   };
(() => {
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const entre = (t, a, b) => cl((t - a) / (b - a));
  const sale = (x) => 1 - Math.pow(1 - cl(x), 3);
  const vaiven = (x) => ((x = cl(x)) < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const n = (x) => +x.toFixed(3);
  const FORMAS = "path,rect,circle,ellipse,polygon,polyline,line";

  // Cada trazo suelto se dibuja a la vez; si no, un nombre en curvas saldría letra por letra.
  const trazosDe = (el) => {
    const d = el.tagName.toLowerCase() === "path" && el.getAttribute("d");
    return d && !/m/.test(d.trim().slice(1)) ? d.split(/(?=M)/).filter((x) => x.trim()).map((x) => `<path d="${x}"/>`) : [null];
  };

  // Esquinas: puntos donde el trazo cambia de dirección. En un círculo, los cuatro extremos.
  function nodos(el, largo) {
    const N = 160, p = Array.from({ length: N }, (_, i) => el.getPointAtLength((largo * i) / N)), r = [];
    const giro = p.map((q, i) => {
      const a = p[(i + N - 2) % N], b = p[(i + 2) % N];
      const g = Math.abs(Math.atan2(b.y - q.y, b.x - q.x) - Math.atan2(q.y - a.y, q.x - a.x));
      return Math.min(g, 2 * Math.PI - g);
    });
    giro.forEach((g, i) => {
      if (g > 0.5 && [-3, -2, -1, 1, 2, 3].every((k) => giro[(i + k + N) % N] <= g + (k < 0 ? -1e-9 : 1e-9))) r.push({ ...{ x: p[i].x, y: p[i].y }, en: i / N });
    });
    return r.length ? r.slice(0, 24) : [0, 0.25, 0.5, 0.75].map((k) => ({ x: p[k * N].x, y: p[k * N].y, en: k }));
  }

  // Bordes que comparten varias piezas: por ahí pasan las guías.
  function bordes(valores, tol, max) {
    const g = [];
    for (const v of [...valores].sort((a, b) => a - b)) {
      const u = g[g.length - 1];
      if (u && v - u.v < tol) u.n++;
      else g.push({ v, n: 1 });
    }
    const [a, z] = [g[0], g[g.length - 1]];
    const medio = g.slice(1, -1).sort((p, q) => q.n - p.n || p.v - q.v).slice(0, max - 2);
    return [a, ...medio, z].filter((x, i, l) => l.indexOf(x) === i).map((x) => x.v).sort((p, q) => p - q);
  }

  function logo(fuente, { guias = 8 } = {}) {
    const caja = document.createElement("div");
    caja.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none";
    caja.innerHTML = fuente;
    const svg = caja.querySelector("svg");
    if (!svg) throw new Error("marca: el logotipo debe ser un <svg>");
    if (svg.querySelector("text")) throw new Error("marca: el logotipo tiene texto; conviértelo a curvas para que salga con su letra exacta");
    if (svg.querySelector("image")) throw new Error("marca: el logotipo trae una foto dentro del SVG; hace falta el archivo en vectores");
    if (svg.querySelector("use")) throw new Error("marca: el logotipo usa <use>; reemplázalo por la forma original");
    (document.body || document.documentElement).append(caja);
    const base = svg.getScreenCTM().inverse(), piezas = [];
    for (const el of svg.querySelectorAll(FORMAS)) {
      if (el.closest("defs,clipPath,mask,symbol")) continue;
      const cs = getComputedStyle(el), m = base.multiply(el.getScreenCTM()), k = Math.hypot(m.a, m.b);
      let op = 1;
      for (let p = el; p && p !== svg; p = p.parentElement) op *= +getComputedStyle(p).opacity;
      if (cs.display === "none" || !op || (cs.fill === "none" && cs.stroke === "none")) continue;
      const tr = `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map(n).join(" ")})`;
      const forma = el.cloneNode(false);
      for (const a of [...forma.attributes]) if (/^(style|class|id|transform|opacity|fill|stroke.*|clip-path|mask|filter)$/.test(a.name)) forma.removeAttribute(a.name);
      const esq = (b) => [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]
        .map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
      const trazos = trazosDe(el).map((html) => {
        let x = el;
        if (html) {
          const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
          g.innerHTML = html; x = g.firstChild; svg.append(g);
        }
        const largo = x.getTotalLength(), e = esq(x.getBBox());
        const r = { html: html || forma.outerHTML, largo, xs: e.map((q) => q[0]), ys: e.map((q) => q[1]),
          nodos: largo ? nodos(x, largo).map((q) => ({ x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f, en: q.en })) : [] };
        if (html) x.parentNode.remove();
        return r;
      }).filter((x) => x.largo);
      piezas.push({ tr, k, op, trazos, forma: forma.outerHTML, fill: cs.fill, regla: cs.fillRule, stroke: cs.stroke, grosor: cs.strokeWidth, punta: cs.strokeLinecap, union: cs.strokeLinejoin });
    }
    const defs = [...svg.querySelectorAll("linearGradient,radialGradient")].map((x) => x.outerHTML).join("");
    caja.remove();
    if (!piezas.length) throw new Error("marca: el logotipo no tiene formas que dibujar");
    const T = piezas.flatMap((p) => p.trazos), X = T.flatMap((x) => x.xs), Y = T.flatMap((x) => x.ys);
    const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    const w = x1 - x0, h = y1 - y0, lado = Math.max(w, h);
    const gx = bordes(X, lado * 0.02, guias), gy = bordes(Y, lado * 0.02, guias);

    const relleno = (op = 1) => `<defs>${defs}</defs>` + piezas.map((p) => `<g transform="${p.tr}" opacity="${n(p.op * op)}" fill="${p.fill.replace(/"/g, "'")}" ` +
      `fill-rule="${p.regla}" stroke="${p.stroke.replace(/"/g, "'")}" stroke-width="${p.grosor}" stroke-linecap="${p.punta}" stroke-linejoin="${p.union}">${p.forma}</g>`).join("");

    return {
      /** Caja real del dibujo dentro del SVG. */
      x: x0, y: y0, ancho: w, alto: h,
      /** Dónde ponerlo: centro y ancho en pantalla. Se pasa a construir() y a fijo(). */
      en: (cx, cy, ancho) => ({ cx, cy, escala: ancho / w }),
      /** El logotipo original, terminado. */
      fijo: ({ cx = 0, cy = 0, escala = 1, opacidad = 1 } = {}) =>
        `<g transform="translate(${n(cx)} ${n(cy)}) scale(${n(escala)}) translate(${n(-x0 - w / 2)} ${n(-y0 - h / 2)})">${relleno(opacidad)}</g>`,
      /** p de 0 a 1: guías, trazo con nodos, relleno y salida de las guías. En 1 queda el logotipo original. */
      construir(p, { cx = 0, cy = 0, escala = 1, linea = "#ffffff", guia = linea, grosor = 3, margen = 0.35, conNodos = true } = {}) {
        p = cl(p);
        const u = 1 / escala, m = lado * margen, fuera = vaiven(entre(p, 0.76, 1)), out = [];
        if (p < 1) {
          const lin = (i, tot, a) => { const k = sale(entre(p, (0.14 * i) / tot, 0.2 + (0.14 * i) / tot)); return [a[0] + (a[1] - a[0]) * fuera, a[0] + (a[1] - a[0]) * k]; };
          gx.forEach((x, i) => { const [a, b] = lin(i, gx.length, [y0 - m, y1 + m]); if (b > a) out.push(`<path d="M${n(x)} ${n(a)}V${n(b)}"/>`); });
          gy.forEach((y, i) => { const [a, b] = lin(i, gy.length, [x0 - m, x1 + m]); if (b > a) out.push(`<path d="M${n(a)} ${n(y)}H${n(b)}"/>`); });
        }
        const G = `<g fill="none" stroke="${guia}" stroke-width="${n(grosor * 0.4 * u)}" opacity=".55">${out.join("")}</g>`;
        let i = 0, tz = "", nd = "";
        const borra = 1 - entre(p, 0.78, 0.92);
        for (const pz of piezas) {
          tz += `<g transform="${pz.tr}" stroke-width="${n((grosor * u) / pz.k)}">`;
          for (const x of pz.trazos) {
            const ini = 0.14 + (0.18 * i++) / T.length, q = vaiven(entre(p, ini, ini + 0.34));
            if (q > 0 && borra > 0) tz += x.html.replace(/\/?>/, ` stroke-dasharray="${n(x.largo)}" stroke-dashoffset="${n(x.largo * (1 - q))}"$&`);
            if (conNodos) for (const o of x.nodos) {
              const s = sale((q - o.en) * 6) * borra * 2.6 * grosor * u;
              if (s > 0) nd += `<rect x="${n(o.x - s / 2)}" y="${n(o.y - s / 2)}" width="${n(s)}" height="${n(s)}"/>`;
            }
          }
          tz += "</g>";
        }
        return `<g transform="translate(${n(cx)} ${n(cy)}) scale(${n(escala)}) translate(${n(-x0 - w / 2)} ${n(-y0 - h / 2)})">` + G +
          relleno(entre(p, 0.6, 0.78)) + `<g fill="none" stroke="${linea}" opacity="${n(borra)}">${tz}</g><g fill="${linea}">${nd}</g></g>`;
      },
    };
  }

  const medir = document.createElement("canvas").getContext("2d");
  /** Texto que sube por detrás de una máscara, palabra por palabra. y es la línea base. */
  function nombre(texto, t, { x = 0, y = 0, px = 96, color = "#fff", peso = 800, letra = "Inter, sans-serif", ancla = "middle", dur = 0.6, cada = 0.08, colores = {} } = {}) {
    medir.font = `${peso} ${px}px ${letra}`;
    const pal = texto.split(" "), esp = medir.measureText(" ").width, an = pal.map((q) => medir.measureText(q).width);
    const total = an.reduce((a, b) => a + b, 0) + esp * (pal.length - 1);
    let cx = x - (ancla === "middle" ? total / 2 : ancla === "end" ? total : 0);
    return pal.map((q, i) => {
      const k = sale((t - i * cada) / dur), izq = cx;
      cx += an[i] + esp;
      if (k <= 0) return "";
      const limpio = q.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return `<svg x="${n(izq - px * 0.1)}" y="${n(y - px)}" width="${n(an[i] + px * 0.2)}" height="${n(px * 1.3)}" overflow="hidden"><text x="${n(px * 0.1)}" y="${n(px + px * 1.3 * (1 - k))}" ` +
        `font-family="${letra.replace(/"/g, "'")}" font-weight="${peso}" font-size="${px}" fill="${colores[q] || color}">${limpio}</text></svg>`;
    }).join("");
  }

  /** Franjas de color que cubren la pantalla una tras otra. Devuelve los rectángulos. */
  const cortina = (t, colores, { W, H, dur = 0.5, cada = 0.12, abajo = true } = {}) => colores.map((c, i) => {
    const k = vaiven((t - i * cada) / dur);
    return k > 0 ? `<rect width="${W}" height="${n(H * k)}" y="${abajo ? n(H * (1 - k)) : 0}" fill="${c}"/>` : "";
  }).join("");

  /** De 1 a 0 después de cada golpe de la música. Sin golpes, siempre 0. */
  const pulso = (t, golpes = [], dura = 0.3) => {
    const g = golpes.filter((x) => x <= t + 1e-6).pop();
    return g === undefined ? 0 : Math.pow(1 - cl((t - g) / dura), 2);
  };

  window.marca = { logo, nombre, cortina, pulso, entre, sale, vaiven };
})();
