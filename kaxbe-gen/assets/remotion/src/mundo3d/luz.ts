// Luz de dos tonos para el mundo y para las tarjetas de personajes.
// Parte de lights.ts y shade.ts de mromidev/claude-animated-shorts (commit e3b817b), MIT, Copyright (c) 2026 Mr omi.
// Ver LICENCIA. Cambios: luces de noche e interior, lámparas cercanas, y tarjetas que no dependen de la anatomía.
import * as THREE from "three";
import type { GradeParams } from "./color";
import { tejer } from "./telas";

type C3 = [number, number, number];
export type NombreLuz = "dia" | "atardecer" | "noche" | "interior" | "cuarto" | "luna" | "miedo";
export type Luz = {
  /** de dónde viene el sol o la luna: azimut en grados (0 = del fondo, 90 = de la derecha, 180 = de atrás de la cámara) y altura */
  sol: [number, number];
  /** cuánto multiplica al color lo iluminado, lo que está en sombra, y el tinte que levanta la sombra */
  lit: C3; sombra: C3; tinte: C3;
  /** tarjetas: tono general, brillo en sombra, y cuánto oscurece el lado contrario al sol */
  carta: C3; cartaSombra: number; lado: number; ladoTono: C3; borde: C3;
  /** cielo de abajo hacia arriba (colores como se ven en pantalla) y altura en grados de cada uno */
  cielo: { c: string[]; e: number[] };
  niebla: string; cerca: number; lejos: number;
  estrellas: number; astro: string | null;
  grado: GradeParams;
  /** 0 luz de dos tonos, como caricatura; 1 luz suave y redonda, como juguete. La de los muñecos es 1 */
  suave?: number;
};

const plano: GradeParams = { ky: [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1], sat: [1, 1, 1], tintS: [0, 0], tintM: [0, 0], tintH: [0, 0], vig: [0, 0.4] };

const DURAS: Record<"dia" | "atardecer" | "noche" | "interior", Luz> = {
  dia: {
    sol: [128, 46], lit: [1.58, 1.5, 1.33], sombra: [0.3, 0.29, 0.36], tinte: [0.05, 0.06, 0.11],
    carta: [1, 0.97, 0.95], cartaSombra: 0.86, lado: 0.14, ladoTono: [0.92, 0.9, 0.96], borde: [0, 0, 0],
    cielo: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    niebla: "#b8d0ec", cerca: 25, lejos: 300, estrellas: 0, astro: null,
    grado: { ky: [0, 0.1, 0.28, 0.6, 0.835, 0.945, 1], sat: [1, 1.05, 1], tintS: [0.01, 0.002], tintM: [0, 0], tintH: [0.006, 0], vig: [0.12, 0.45] },
  },
  atardecer: {
    sol: [118, 17], lit: [1.42, 0.86, 0.5], sombra: [0.2, 0.17, 0.3], tinte: [0.04, 0.06, 0.17],
    carta: [1, 0.86, 0.72], cartaSombra: 0.88, lado: 0.2, ladoTono: [0.85, 0.8, 0.95], borde: [0.95, 0.52, 0.16],
    cielo: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    niebla: "#efb489", cerca: 50, lejos: 380, estrellas: 0, astro: "#ffcf9e",
    grado: { ky: [0, 0.09, 0.245, 0.54, 0.8, 0.93, 1], sat: [1, 1.12, 1.15], tintS: [0.02, 0.002], tintM: [0, 0], tintH: [-0.012, 0.006], vig: [0.2, 0.4] },
  },
  noche: {
    sol: [-35, 38], lit: [0.3, 0.42, 0.66], sombra: [0.1, 0.13, 0.24], tinte: [0.008, 0.014, 0.035],
    carta: [0.42, 0.5, 0.68], cartaSombra: 0.75, lado: 0.26, ladoTono: [0.75, 0.8, 1], borde: [0.25, 0.42, 0.7],
    cielo: { c: ["#2f5c7c", "#234a6d", "#17345a", "#0f2446", "#0a1830"], e: [0, 5, 14, 28, 60] },
    niebla: "#1f4260", cerca: 12, lejos: 120, estrellas: 1, astro: "#fff3cf",
    grado: { ...plano, ky: [0, 0.09, 0.24, 0.5, 0.76, 0.91, 1], sat: [1.05, 1.1, 1.05], vig: [0.32, 0.35] },
  },
  interior: {
    sol: [30, 60], lit: [0.34, 0.4, 0.46], sombra: [0.13, 0.17, 0.21], tinte: [0.004, 0.01, 0.014],
    carta: [0.55, 0.6, 0.64], cartaSombra: 0.8, lado: 0.2, ladoTono: [0.8, 0.88, 0.95], borde: [0, 0, 0],
    cielo: { c: ["#0a1418", "#0a1418", "#0a1418", "#0a1418", "#0a1418"], e: [0, 5, 14, 28, 60] },
    niebla: "#0a1418", cerca: 6, lejos: 45, estrellas: 0, astro: null,
    grado: { ...plano, ky: [0, 0.09, 0.24, 0.5, 0.76, 0.91, 1], sat: [1.05, 1.08, 1.05], vig: [0.38, 0.3] },
  },
};

// Luces suaves, para muñecos: sin línea negra (tinta={0}) y con sombras de color.
const cuarto: Luz = {
  ...DURAS.dia, suave: 1, sol: [148, 48], lit: [1.72, 1.52, 1.3], sombra: [0.62, 0.47, 0.54], tinte: [0.02, 0.012, 0.03],
  cielo: { c: ["#4a3550", "#4a3550", "#4a3550", "#4a3550", "#4a3550"], e: [0, 5, 14, 28, 60] },
  niebla: "#4a3550", cerca: 14, lejos: 60, grado: { ...plano, sat: [1.05, 1.1, 1.05], vig: [0.2, 0.4] },
};
const luna: Luz = {
  ...DURAS.noche, suave: 1, sol: [145, 44], lit: [1.2, 1.24, 1.56], sombra: [0.4, 0.42, 0.74], tinte: [0.012, 0.016, 0.05],
  cielo: { c: ["#6a5aa8", "#4c489a", "#333a86", "#232c6c", "#171f50"], e: [0, 5, 14, 28, 60] },
  niebla: "#4c489a", cerca: 14, lejos: 90, astro: null, grado: { ...plano, sat: [0.95, 0.94, 1], vig: [0.24, 0.4] },
};
// Terror: noche azul y oscura. Lo que se deba ver lleva una Lampara cálida cerca.
const miedo: Luz = {
  ...DURAS.noche, suave: 1, sol: [140, 40], lit: [0.44, 0.56, 0.95], sombra: [0.1, 0.12, 0.25], tinte: [0.003, 0.005, 0.014],
  cielo: { c: ["#24365c", "#1a2a4e", "#121f40", "#0c1631", "#070d20"], e: [0, 5, 14, 28, 60] },
  niebla: "#16233f", cerca: 9, lejos: 70, estrellas: 0.8, astro: null, grado: { ...plano, sat: [1, 1.06, 1.05], vig: [0.42, 0.32] },
};
export const LUCES: Record<NombreLuz, Luz> = { ...DURAS, cuarto, luna, miedo };

const v3 = () => ({ value: new THREE.Vector3() });
/** Un juego de estos valores por <Mundo>: así dos escenas en un fundido no se pisan. */
export const crearTonos = () => ({
  uLit: v3(), uSombra: v3(), uTinte: v3(), uCarta: v3(), uLadoTono: v3(), uBorde: v3(),
  uCartaSombra: { value: 1 }, uLado: { value: 0 }, uSuave: { value: 0 },
});
export type Tonos = ReturnType<typeof crearTonos>;
export const ponerLuz = (t: Tonos, l: Luz) => {
  t.uLit.value.set(...l.lit); t.uSombra.value.set(...l.sombra); t.uTinte.value.set(...l.tinte);
  t.uCarta.value.set(...l.carta); t.uLadoTono.value.set(...l.ladoTono); t.uBorde.value.set(...l.borde);
  t.uCartaSombra.value = l.cartaSombra; t.uLado.value = l.lado; t.uSuave.value = l.suave ?? 0;
};

// Dentro del ciclo de luces de three: guarda la sombra real del sol y lo que aportaron las lámparas cercanas.
const LUCES_DE_THREE = THREE.ShaderChunk.lights_fragment_begin
  .replace("directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]",
    "solVe = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]")
  .replace("vDirectionalShadowCoord[ i ] ) : 1.0;", "vDirectionalShadowCoord[ i ] ) : 1.0;\n\t\tdirectLight.color *= solVe;")
  .replace("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )",
    "lamparas = reflectedLight.directDiffuse;\n#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )");
if (!LUCES_DE_THREE.includes("directLight.color *= solVe") || !LUCES_DE_THREE.includes("lamparas = "))
  throw new Error("mundo3d: cambió el sombreado de three; usa la versión fijada en package.json");

const DECL = `#include <common>
uniform vec3 uLit; uniform vec3 uSombra; uniform vec3 uTinte; uniform vec3 uCarta; uniform vec3 uLadoTono; uniform vec3 uBorde;
uniform float uCartaSombra; uniform float uLado; uniform float uSuave;`;
const PREVIO = "float solVe = 1.0;\nvec3 lamparas = vec3( 0.0 );\n" + LUCES_DE_THREE;

const MUNDO = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 solV = directionalLights[ 0 ].direction;
  vec3 arribaV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float ndl = max( dot( geometryNormal, solV ), 0.0 );
  float sol = solVe * mix( smoothstep( 0.0, 0.2, ndl ), sqrt( ndl ), uSuave );                              // 0 = sombra, 1 = iluminado
  float cieloK = mix( mix( 0.84, 0.72, uSuave ), 1.0, 0.5 + 0.5 * dot( geometryNormal, arribaV ) );  // lo que mira arriba, un poco más claro
  vec3 lit = uLit * mix( 1.0, ndl, 0.35 );
  reflectedLight.directDiffuse = diffuseColor.rgb * mix( uSombra, lit, sol ) * cieloK + uTinte * ( 1.0 - sol ) + lamparas;
  reflectedLight.indirectDiffuse = vec3( 0.0 );
}
#endif
`;

const CARTA = /* glsl */ `
vec3 outgoingLight = diffuseColor.rgb * uCarta;
#if NUM_DIR_LIGHTS > 0
{
  vec3 solV = directionalLights[ 0 ].direction;
  float lado = sign( solV.x ) * smoothstep( 0.0, 0.35, abs( solV.x ) );
  float uu = clamp( ( vMapUv.x - 0.5 ) / 0.32, -1.0, 1.0 ) * sign( dFdx( vMapUv.x ) + 1e-7 );
  float lejos = smoothstep( -0.15, 0.9, -uu * lado );                            // lado contrario al sol
  outgoingLight *= mix( uCartaSombra, 1.0, solVe ) * ( 1.0 - uLado * lejos ) * mix( vec3( 1.0 ), uLadoTono, lejos * 0.5 );
  // filo de luz por dentro del contorno, del lado del sol
  vec2 d2 = normalize( solV.xy + vec2( 1e-5 ) );
  vec2 paso = normalize( d2.x * dFdx( vMapUv ) + d2.y * dFdy( vMapUv ) + vec2( 1e-9 ) );
  float fuera = 1.0 - texture2D( map, vMapUv + paso * 0.018 ).a;
  float noTinta = smoothstep( 0.04, 0.12, dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) );
  outgoingLight += uBorde * fuera * noTinta * mix( 0.4, 1.0, solVe );
}
#endif
outgoingLight += lamparas;
`;

/** Lambert normal -> luz de dos tonos. Se aplica sola a los materiales que estén dentro de <Mundo>. */
export const dosTonos = (m: THREE.MeshLambertMaterial, t: Tonos) => {
  const tela = m.userData.tela;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, t);
    if (tela) tejer(sh, tela);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", DECL)
      .replace("#include <lights_fragment_begin>", PREVIO)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + MUNDO);
  };
  m.customProgramCacheKey = () => `kaxbe-mundo-${tela?.id ?? 0}`;
  m.needsUpdate = true;
};
export const luzDeCarta = (m: THREE.MeshLambertMaterial, t: Tonos) => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, t);
    const antes = sh.fragmentShader;
    sh.fragmentShader = antes
      .replace("#include <common>", DECL)
      .replace("#include <lights_fragment_begin>", PREVIO)
      .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", CARTA);
    if (!sh.fragmentShader.includes("uBorde * fuera")) throw new Error("mundo3d: cambió el material Lambert de three");
  };
  m.customProgramCacheKey = () => "kaxbe-carta";
};

// El mapeo de tonos del final cambia los colores. Para lo que tiene color propio (cielo, niebla) se calcula al revés:
// qué valor hay que escribir para que en pantalla salga el color pedido.
const neutral = (c: number[]) => {
  const x = Math.min(c[0], c[1], c[2]), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  const v = c.map((k) => k - off), peak = Math.max(v[0], v[1], v[2]), S = 0.76;
  if (peak < S) return v;
  const d = 1 - S, np = 1 - (d * d) / (peak + d - S), g = 1 - 1 / (0.15 * (peak - np) + 1);
  return v.map((k) => ((k * np) / peak) * (1 - g) + np * g);
};
export const enPantalla = (color: THREE.ColorRepresentation) => {
  const t = new THREE.Color(color), meta = [t.r, t.g, t.b].map((k) => Math.min(k, 0.985));
  let c = meta.slice();
  for (let i = 0; i < 60; i++) { const y = neutral(c); c = c.map((k, j) => Math.max(0, k + (meta[j] - y[j]))); }
  return new THREE.Color().setRGB(c[0], c[1], c[2]);
};
