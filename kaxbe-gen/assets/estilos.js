/* Acabados para escenas SVG: el mismo dibujo se ve hecho a mano con otro material.
   Uso:  const E = estilos("pizarra", { W: 1080, H: 1920 });
         svg.innerHTML = E.defs(t) + E.fondo() + E.capa(dibujo) + E.encima();
   Todo sale de t: ningún azar cambia entre un cuadro y otro. Guía: references/estilos.md */
(function (raiz) {
  const azar = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const f = (id, cuerpo) => `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">${cuerpo}</filter>`;
  const ruido = (freq, oct, semilla, r) => `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${semilla}" result="${r}"/>`;
  const mover = (de, con, k, r) => `<feDisplacementMap in="${de}" in2="${con}" scale="${k}" xChannelSelector="R" yChannelSelector="G" result="${r}"/>`;
  // ruido -> máscara: el canal rojo pasa a transparencia, con contraste
  const mascara = (de, k, c, r) => `<feColorMatrix in="${de}" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${k} 0 0 0 ${c}" result="${r}"/>`;
  const gris = "0.3 0.59 0.11 0 0 ";

  // cuadros: cuántas veces por segundo cambia el pulso de la mano (0 = quieto)
  const LISTA = {
    pizarra: { cuadros: 0, colores: { tinta: "#F4F1E6", acento: "#FFD96A", segundo: "#8FD3E8", tercero: "#F2A0A0", fondo: "#24433A" } },
    libreta: { cuadros: 0, colores: { tinta: "#22252B", acento: "#FFD84A", segundo: "#C9CDD3", tercero: "#D9483B", fondo: "#FBF8F0" } },
    tinta: { cuadros: 6, colores: { tinta: "#17181A", acento: "#B3261E", segundo: "#6E7276", tercero: "#B9BBB8", fondo: "#EFE8D8" } },
    acuarela: { cuadros: 0, colores: { tinta: "#3A3F55", acento: "#D9694A", segundo: "#4C8BA8", tercero: "#E3B04B", fondo: "#FAF6EC" } },
    manga: { cuadros: 8, colores: { tinta: "#0B0B0D", acento: "#D8202A", segundo: "#8A8A8A", tercero: "#CFCFCF", fondo: "#FBFAF6" } },
    sombras: { cuadros: 0, colores: { tinta: "#1B0E08", acento: "#A3301C", segundo: "#5A3A12", tercero: "#2F5A3A", fondo: "#F0B45A" } },
    recorte: { cuadros: 0, colores: { tinta: "#2B2A33", acento: "#E4572E", segundo: "#2E86AB", tercero: "#F6C445", fondo: "#F1E7D3" } },
  };

  // línea alrededor de la silueta, pintada por detrás
  const CONTORNO = (de, r, color) => `<feMorphology in="${de}" operator="dilate" radius="${r}" result="cg"/><feComponentTransfer in="cg" result="cs"><feFuncA type="linear" slope="3"/></feComponentTransfer><feFlood flood-color="${color}"/><feComposite in2="cs" operator="in" result="cl"/><feMerge><feMergeNode in="cl"/><feMergeNode in="${de}"/></feMerge>`;

  const FILTROS = {
    pizarra: (s) => f("k-capa", ruido(0.03, 2, 3, "o") + mover("SourceGraphic", "o", 5, "d") + ruido("0.55 0.9", 2, 8, "g") + mascara("g", 9, -3.4, "m")
      + `<feComposite in="d" in2="m" operator="in" result="t"/><feGaussianBlur in="d" stdDeviation="7" result="p"/><feComponentTransfer in="p" result="p2"><feFuncA type="linear" slope=".16"/></feComponentTransfer><feMerge><feMergeNode in="p2"/><feMergeNode in="t"/></feMerge>`),
    libreta: (s) => f("k-capa", ruido(0.018, 2, 5, "o") + mover("SourceGraphic", "o", 7, "d")),
    tinta: (s) => f("k-capa", `<feColorMatrix in="SourceGraphic" type="matrix" values="${gris}${gris}${gris}0 0 0 1 0" result="n"/>`
      + ruido(0.012, 3, 4 + s, "o") + mover("n", "o", 20, "d") + `<feGaussianBlur in="d" stdDeviation="10" result="b"/><feComponentTransfer in="b" result="agua"><feFuncA type="linear" slope=".5"/></feComponentTransfer>`
      + ruido("0.004 0.011", 4, 9, "g") + mascara("g", 2.6, -0.75, "m") + `<feComposite in="d" in2="m" operator="in" result="seco"/><feMerge><feMergeNode in="agua"/><feMergeNode in="seco"/></feMerge>`)
      + f("k-figura", `<feColorMatrix in="SourceGraphic" type="matrix" values=".24 .47 .09 0 -.04 .24 .47 .09 0 -.04 .24 .47 .09 0 -.03 0 0 0 1 0" result="n"/>` + ruido(0.03, 2, 4 + s, "o") + mover("n", "o", 7, "d") + CONTORNO("d", 2, "#17181A"))
      + f("k-acento", ruido(0.05, 2, 6, "o") + mover("SourceGraphic", "o", 6, "d")),
    acuarela: (s) => f("k-capa", ruido(0.014, 4, 7, "o") + mover("SourceGraphic", "o", 24, "d")
      + `<feMorphology in="d" operator="erode" radius="3" result="e"/><feGaussianBlur in="e" stdDeviation="5" result="eb"/><feComposite in="d" in2="eb" operator="arithmetic" k1="0" k2="1" k3="-.62" k4="0" result="orilla"/>`
      + ruido(0.007, 4, 12, "g") + mascara("g", 1.7, -0.18, "m") + `<feComposite in="d" in2="m" operator="in" result="lavado"/><feComponentTransfer in="lavado" result="l2"><feFuncA type="linear" slope=".92"/></feComponentTransfer><feMerge><feMergeNode in="l2"/><feMergeNode in="orilla"/></feMerge>`)
      + f("k-figura", ruido(0.02, 3, 7, "o") + mover("SourceGraphic", "o", 8, "d") + ruido(0.02, 3, 12, "g") + mascara("g", 0.9, 0.42, "m") + `<feComposite in="d" in2="m" operator="in" result="l"/>` + CONTORNO("l", 1.5, "#3A3F55")),
    // trama: una cuadrícula borrosa sumada al gris; donde pasa de la mitad queda papel, donde no, tinta
    manga: (s, W, H) => [["k-capa", 0], ["k-figura", 0.3]].map(([id, claro]) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">`
      + ruido(0.02, 1, 2 + s, "o") + mover("SourceGraphic", "o", 3, "s0") + `<feColorMatrix in="s0" type="matrix" values="${gris}${gris}${gris}0 0 0 1 0" result="n0"/><feComponentTransfer in="n0" result="n">${["R", "G", "B"].map((c) => `<feFunc${c} type="table" tableValues="0 ${0.25 + claro * 0.5} ${0.5 + claro} ${Math.min(1, 0.75 + claro)} 1"/>`).join("")}</feComponentTransfer>`
      + `<feFlood flood-color="#000" x="0" y="0" width="16" height="16" result="q0"/><feFlood flood-color="#fff" x="0" y="0" width="8" height="8" result="q1"/><feFlood flood-color="#fff" x="8" y="8" width="8" height="8" result="q2"/>`
      + `<feMerge x="0" y="0" width="16" height="16" result="q"><feMergeNode in="q0"/><feMergeNode in="q1"/><feMergeNode in="q2"/></feMerge><feTile in="q" result="t0"/><feGaussianBlur in="t0" stdDeviation="2.4" result="tr"/>`
      + `<feComposite in="n" in2="tr" operator="arithmetic" k1="0" k2="1" k3="1.1" k4="-.55" result="su"/><feComponentTransfer in="su" result="u"><feFuncR type="linear" slope="8" intercept="-3.5"/><feFuncG type="linear" slope="8" intercept="-3.5"/><feFuncB type="linear" slope="8" intercept="-3.5"/><feFuncA type="linear" slope="4"/></feComponentTransfer>`
      + `<feComposite in="u" in2="s0" operator="in" result="bn"/>` + CONTORNO("bn", 5, "#0B0B0D") + "</filter>").join("")
      + f("k-acento", ruido(0.02, 1, 2 + s, "o") + mover("SourceGraphic", "o", 3, "d") + CONTORNO("d", 4, "#0B0B0D")),
    sombras: (s) => f("k-capa", `<feColorMatrix in="SourceGraphic" type="matrix" values=".8 .1 .02 0 .05  .08 .5 .02 0 .025  .04 .08 .32 0 .012  0 0 0 .92 0" result="n"/><feGaussianBlur in="n" stdDeviation="1.6" result="b"/><feGaussianBlur in="n" stdDeviation="16" result="h"/><feComponentTransfer in="h" result="h2"><feFuncA type="linear" slope=".4"/></feComponentTransfer><feMerge><feMergeNode in="h2"/><feMergeNode in="b"/></feMerge>`),
    recorte: (s) => f("k-capa", ruido(0.05, 2, 4, "o") + mover("SourceGraphic", "o", 5, "d")
      + `<feMorphology in="d" operator="dilate" radius="4" result="g"/><feFlood flood-color="#FFFDF6"/><feComposite in2="g" operator="in" result="filo"/>`
      + `<feGaussianBlur in="g" stdDeviation="9" result="sb"/><feOffset in="sb" dx="9" dy="15" result="so"/><feColorMatrix in="so" type="matrix" values="0 0 0 0 .12  0 0 0 0 .08  0 0 0 0 .1  0 0 0 .42 0" result="sombra"/>`
      + ruido(0.35, 2, 15, "p") + `<feColorMatrix in="p" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .5 0 0 0 -.17" result="fibra"/><feComposite in="fibra" in2="d" operator="in" result="fib"/><feMerge><feMergeNode in="sombra"/><feMergeNode in="filo"/><feMergeNode in="d"/><feMergeNode in="fib"/></feMerge>`),
  };

  const papel = (W, H, color, oscuro, fuerza, freq) => `<rect width="${W}" height="${H}" fill="${color}"/><filter id="k-papel" x="0" y="0" width="100%" height="100%">${ruido(freq, 4, 21, "p")}<feColorMatrix in="p" type="matrix" values="0 0 0 0 ${oscuro}  0 0 0 0 ${oscuro}  0 0 0 0 ${oscuro}  ${fuerza} 0 0 0 ${-fuerza * 0.42}"/></filter><rect width="${W}" height="${H}" filter="url(#k-papel)"/>`;
  const orilla = (W, H, c, k) => `<radialGradient id="k-orilla" cx=".5" cy=".48" r=".75"><stop offset=".55" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${k}"/></radialGradient><rect width="${W}" height="${H}" fill="url(#k-orilla)"/>`;
  const FONDOS = {
    pizarra: (W, H, c) => papel(W, H, c.fondo, 1, 0.2, "0.003 0.006") + orilla(W, H, "#0b1a15", 0.55),
    libreta: (W, H, c) => papel(W, H, c.fondo, 0.4, 0.1, 0.4) + `<pattern id="k-puntos" width="48" height="48" patternUnits="userSpaceOnUse"><circle cx="24" cy="24" r="2.6" fill="#B9BDC6"/></pattern><rect width="${W}" height="${H}" fill="url(#k-puntos)"/>`,
    tinta: (W, H, c) => papel(W, H, c.fondo, 0.35, 0.35, "0.02 0.3") + orilla(W, H, "#8a6f45", 0.28),
    acuarela: (W, H, c) => papel(W, H, c.fondo, 0.45, 0.22, 0.09),
    manga: (W, H, c) => papel(W, H, c.fondo, 0.4, 0.07, 0.5),
    sombras: (W, H, c) => `<radialGradient id="k-vela" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#FFE7A8"/><stop offset=".45" stop-color="${c.fondo}"/><stop offset="1" stop-color="#5E2A0C"/></radialGradient><rect width="${W}" height="${H}" fill="url(#k-vela)"/><pattern id="k-tela" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0H6M0 0V6" stroke="#7a3f12" stroke-width="1.2" opacity=".22"/></pattern><rect width="${W}" height="${H}" fill="url(#k-tela)"/>`,
    recorte: (W, H, c) => papel(W, H, c.fondo, 0.35, 0.22, 0.3) + orilla(W, H, "#6b4a2a", 0.25),
  };

  raiz.estilos = function (nombre, { W = 1080, H = 1920 } = {}) {
    const e = LISTA[nombre];
    if (!e) throw new Error(`estilos: no existe "${nombre}". Hay: ${Object.keys(LISTA).join(", ")}`);
    return {
      colores: e.colores,
      /** filtros del estilo en el segundo t */
      defs: (t = 0) => `<defs>${FILTROS[nombre](e.cuadros ? Math.floor(t * e.cuadros + 1e-6) % 4 : 0, W, H)}</defs>`,
      fondo: () => FONDOS[nombre](W, H, e.colores),
      /** pasa el dibujo por el material. En recorte y sombras, una llamada por cada pieza que se mueva aparte */
      capa: (dibujo, atributos = "") => `<g filter="url(#k-capa)" ${atributos}>${dibujo}</g>`,
      /** igual, pero más nítido: para el personaje, que no se pierda en el fondo */
      figura: (dibujo, atributos = "") => `<g filter="url(#${["tinta", "acuarela", "manga"].includes(nombre) ? "k-figura" : "k-capa"})" ${atributos}>${dibujo}</g>`,
      /** lo único que conserva su color en tinta y manga; en los demás es igual a capa */
      acento: (dibujo) => `<g filter="url(#${nombre === "tinta" || nombre === "manga" ? "k-acento" : "k-capa"})">${dibujo}</g>`,
      /** línea que se dibuja sola entre t0 y t0 + dur */
      trazo: (d, t, t0, dur, { color = e.colores.tinta, grueso = 9 } = {}) => {
        const k = Math.min(1, Math.max(0, (t - t0) / dur)), s = k * k * (3 - 2 * k);
        return s <= 0 ? "" : `<path d="${d}" pathLength="1000" fill="none" stroke="${color}" stroke-width="${grueso}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${(s * 1000).toFixed(1)} 2000"/>`;
      },
      /** marcador sobre una palabra o un dato: crece de izquierda a derecha */
      marcador: (x, y, w, h, t, t0, dur = 0.35) => {
        const k = Math.min(1, Math.max(0, (t - t0) / dur));
        return k <= 0 ? "" : `<path d="M${x} ${y + h * 0.12}L${x + w * k} ${y}L${x + w * k - 5} ${y + h}L${x + 6} ${y + h * 0.94}Z" fill="${e.colores.acento}" opacity="${nombre === "pizarra" ? 0.35 : 0.75}"/>`;
      },
      encima: () => (nombre === "sombras" ? orilla(W, H, "#1a0802", 0.6) : ""),
      azar,
    };
  };
  raiz.estilos.lista = Object.keys(LISTA);
})(typeof window === "undefined" ? globalThis : window);
