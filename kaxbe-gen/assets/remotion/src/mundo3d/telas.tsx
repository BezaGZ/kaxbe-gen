// Materiales con textura calculada en el sombreado: tejido, costal, mezclilla, ladrillo... No usan imágenes.
// La trama se pega a la pieza y mide lo mismo en metros en todas. Guía de uso: references/terror.md
import { useMemo } from "react";
import * as THREE from "three";

export const TELAS = {
  punto: 1, costal: 2, mezclilla: 3, fieltro: 4, estambre: 5, ladrillo: 6, madera: 7, oxido: 8, concreto: 9, baldosa: 10,
} as const;
export type NombreTela = keyof typeof TELAS;
type Datos = { id: number; color2: THREE.Color; escala: number; adorno: number; volteada: number };

export type TelaProps = {
  tipo: NombreTela;
  color: string;
  /** segundo color: el dibujo del tejido, la junta del ladrillo o la mancha de óxido */
  color2?: string;
  /** 1 es tamaño real; 2 hace la trama el doble de grande */
  escala?: number;
  /** punto: con grecas del segundo color */
  adorno?: boolean;
  /** gira la trama 90 grados: tablas acostadas */
  volteada?: boolean;
  /** pinta las dos caras de una superficie abierta */
  doble?: boolean;
};
const JUNTA: Partial<Record<NombreTela, string>> = { ladrillo: "#8f877d", baldosa: "#8b7f73", oxido: "#7a3b1d", punto: "#f3ece0" };

/** Va dentro de una malla, en lugar de meshLambertMaterial: <mesh><boxGeometry /><Tela tipo="ladrillo" color="#8a4a38" /></mesh> */
export const Tela = ({ tipo, color, color2, escala = 1, adorno = false, volteada = false, doble = false }: TelaProps) => {
  if (!TELAS[tipo]) throw new Error(`mundo3d: no existe la tela "${tipo}" (hay: ${Object.keys(TELAS).join(", ")})`);
  const c2 = color2 ?? JUNTA[tipo] ?? color;
  // El mismo objeto entre cuadros: si cambiara, el material se compilaría en cada uno.
  const userData = useMemo<{ tela: Datos }>(() => ({ tela: { id: TELAS[tipo], color2: new THREE.Color(c2), escala, adorno: adorno ? 1 : 0, volteada: volteada ? 1 : 0 } }), [tipo, c2, escala, adorno, volteada]);
  return <meshLambertMaterial key={tipo} color={color} userData={userData} side={doble ? THREE.DoubleSide : THREE.FrontSide} />;
};

const FUNCIONES = /* glsl */ `
varying vec3 vTelaP; varying vec3 vTelaN;
uniform vec3 uTela2; uniform float uTelaEscala; uniform float uTelaAdorno; uniform float uTelaVolteada;
float telaAzar(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float telaRuido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(telaAzar(i), telaAzar(i + vec2(1, 0)), f.x), mix(telaAzar(i + vec2(0, 1)), telaAzar(i + vec2(1, 1)), f.x), f.y); }
float telaNubes(vec2 p){ return telaRuido(p) * 0.55 + telaRuido(p * 2.3 + 7.0) * 0.3 + telaRuido(p * 5.1 + 3.0) * 0.15; }
// x: relieve de 0 a 1 · y: cuánto aclara u oscurece · z: cuánto lleva del segundo color
vec3 telaPlana(vec2 q){
  if (uTelaVolteada > 0.5) q = q.yx;
#if KAXBE_TELA == 1
  vec2 s = q / vec2(0.0165, 0.0125); float f = fract(s.x) - 0.5, y = s.y - abs(f) * 1.5, yf = fract(y) - 0.5;
  float h = (1.0 - smoothstep(0.02, 0.25, abs(abs(f) - 0.25))) * (1.0 - pow(abs(yf) * 2.0, 3.0));
  float ix = floor(s.x), iy = mod(floor(y), 26.0), g = 0.0;
  g = max(g, step(abs(iy - 1.0), 0.1)); g = max(g, step(abs(iy - 10.0), 0.1));
  g = max(g, step(abs(abs(mod(ix, 6.0) - 3.0) - (iy - 3.0)), 0.6) * step(2.5, iy) * step(iy, 6.5));
  float rombo = abs(mod(ix, 10.0) - 5.0) + abs(iy - 17.0);
  g = max(g, step(rombo, 4.1) * (1.0 - step(abs(rombo - 2.0), 0.1)));
  return vec3(h, 0.62 + 0.42 * h + 0.1 * (telaAzar(vec2(ix, floor(y))) - 0.5), g * uTelaAdorno);
#elif KAXBE_TELA == 2
  vec2 s = q / 0.0085; s += (telaRuido(q * 40.0) - 0.5) * 0.7; vec2 i = floor(s), f = fract(s) - 0.5; float par = mod(i.x + i.y, 2.0);
  float hilo = par < 0.5 ? cos(f.x * 3.1416) * (0.55 + 0.45 * cos(f.y * 3.1416)) : cos(f.y * 3.1416) * (0.55 + 0.45 * cos(f.x * 3.1416));
  float grueso = telaRuido(vec2(i.x * 0.9, i.y * 0.13)) * 0.5 + telaRuido(vec2(i.x * 0.13, i.y * 0.9 + 40.0)) * 0.5;
  return vec3(hilo, (0.42 + 0.58 * hilo) * (0.72 + 0.56 * grueso) * (0.85 + 0.3 * telaNubes(q * 9.0)), 0.0);
#elif KAXBE_TELA == 3
  float d = 0.5 + 0.5 * sin((q.x + q.y * 0.6) / 0.0045 * 3.1416);
  return vec3(d, (0.8 + 0.22 * d) * (0.72 + 0.6 * telaNubes(q * vec2(26.0, 9.0))), 0.0);
#elif KAXBE_TELA == 4
  float n = telaNubes(q * 150.0), m = telaNubes(q * 22.0);
  return vec3(n, 0.9 + 0.12 * n + 0.1 * (m - 0.5), 0.0);
#elif KAXBE_TELA == 5
  float h = 0.5 + 0.5 * sin(q.x / 0.011 * 6.2832 + telaRuido(q * 30.0) * 5.0), v = 0.5 + 0.5 * sin((q.y + q.x * 0.8) / 0.007 * 6.2832);
  return vec3(h * (0.7 + 0.3 * v), 0.55 + 0.65 * h * (0.75 + 0.25 * v), 0.0);
#elif KAXBE_TELA == 6
  vec2 s = q / vec2(0.25, 0.08); s.x += 0.5 * mod(floor(s.y), 2.0); vec2 i = floor(s), f = abs(fract(s) - 0.5);
  float l = smoothstep(0.5, 0.465, f.x + 0.012 * telaRuido(q * 60.0)) * smoothstep(0.5, 0.4, f.y + 0.03 * telaRuido(q * 60.0 + 9.0)), n = telaNubes(q * 45.0);
  return vec3(l * (0.75 + 0.25 * n), mix(0.75, 0.62 + 0.5 * telaAzar(i) + 0.3 * (n - 0.5), l), 1.0 - l);
#elif KAXBE_TELA == 7
  float s = q.x / 0.145, i = floor(s), f = abs(fract(s) - 0.5), l = smoothstep(0.5, 0.475, f), v = telaNubes(vec2(q.x * 85.0 + i * 13.0, q.y * 3.2 + i * 7.0));
  return vec3(l * (0.7 + 0.3 * v), (0.35 + 0.65 * l) * (0.72 + 0.22 * telaAzar(vec2(i, 3.0)) + 0.5 * (v - 0.35)), 0.0);
#elif KAXBE_TELA == 8
  float n = telaNubes(q * 16.0), k = smoothstep(0.5, 0.62, n);
  return vec3(0.5 + 0.5 * k * telaRuido(q * 160.0), 0.85 + 0.3 * telaRuido(q * 90.0) * k, k);
#elif KAXBE_TELA == 9
  float n = telaNubes(q * 9.0), m = telaRuido(q * 150.0);
  return vec3(m * 0.6 + n * 0.4, 0.72 + 0.4 * n + 0.14 * (m - 0.5), 0.0);
#else
  vec2 s = q / 0.3, i = floor(s), f = abs(fract(s) - 0.5); float l = smoothstep(0.492, 0.472, max(f.x, f.y)), n = telaNubes(q * 24.0);
  return vec3(l, mix(0.7, 0.72 + 0.28 * telaAzar(i) + 0.3 * (n - 0.35), l), 1.0 - l);
#endif
}
vec3 telaEn(vec3 p){
  vec3 w = pow(abs(normalize(vTelaN)), vec3(8.0)); w /= w.x + w.y + w.z; vec3 r = vec3(0.0);
  if (w.z > 0.04) r += telaPlana(p.xy) * w.z; if (w.x > 0.04) r += telaPlana(p.zy + 0.37) * w.x; if (w.y > 0.04) r += telaPlana(p.xz + 0.71) * w.y;
  return r / max(0.001, w.x * step(0.04, w.x) + w.y * step(0.04, w.y) + w.z * step(0.04, w.z));
}
`;
// metros que mide la trama (para borrarla de lejos antes de que parpadee) y qué tan hondo es su relieve
const TRAMA: Record<number, [number, number]> = { 1: [0.0125, 0.0042], 2: [0.0085, 0.0028], 3: [0.0065, 0.0006], 4: [0.007, 0.0005], 5: [0.009, 0.0034], 6: [0.06, 0.006], 7: [0.03, 0.003], 8: [0.02, 0.0016], 9: [0.02, 0.0012], 10: [0.1, 0.004] };
const num = (x: number) => x.toFixed(5);

/** Agrega la trama al sombreado de un material Lambert. La llama luz.ts; no hace falta usarla a mano. */
export const tejer = (sh: { vertexShader: string; fragmentShader: string; uniforms: Record<string, unknown> }, d: Datos) => {
  Object.assign(sh.uniforms, { uTela2: { value: d.color2 }, uTelaEscala: { value: d.escala }, uTelaAdorno: { value: d.adorno }, uTelaVolteada: { value: d.volteada } });
  const [mide, hondo] = TRAMA[d.id];
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vTelaP; varying vec3 vTelaN;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      vec3 telaK = vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), length( modelMatrix[ 2 ].xyz ) );
      vTelaP = position * telaK; vTelaN = normal / telaK;`);
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", `#include <common>\n#define KAXBE_TELA ${d.id}\n${FUNCIONES}`)
    .replace("#include <color_fragment>", `#include <color_fragment>
      vec3 telaQ = vTelaP / uTelaEscala; vec3 telaX = dFdx( telaQ ), telaY = dFdy( telaQ );
      float telaCerca = 1.0 - smoothstep( 0.3, 0.75, max( length( telaX ), length( telaY ) ) / ${num(mide)} );
      vec3 telaA = telaEn( telaQ );
      diffuseColor.rgb = mix( diffuseColor.rgb, uTela2, clamp( telaA.z, 0.0, 1.0 ) ) * mix( 0.88, telaA.y, telaCerca );`)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      if ( telaCerca > 0.02 ) {
        float telaH = ${num(hondo)} * uTelaEscala * telaCerca;
        vec2 dH = vec2( telaEn( telaQ + telaX ).x - telaA.x, telaEn( telaQ + telaY ).x - telaA.x ) * telaH;
        vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx );
        float det = dot( sx, r1 ) * faceDirection;
        normal = normalize( abs( det ) * normal - sign( det ) * ( dH.x * r1 + dH.y * r2 ) );
      }`);
  if (!sh.fragmentShader.includes("telaH") || !sh.fragmentShader.includes("telaCerca")) throw new Error("mundo3d: cambió el material Lambert de three");
};
