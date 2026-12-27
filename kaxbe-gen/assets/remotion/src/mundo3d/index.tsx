// Personaje 2D en mundo 3D: escenario en three.js con luz de dos tonos y contorno de tinta, y personajes dibujados
// en plano que siempre miran a la cámara. Guía de uso: references/mundo3d.md
import { useFrame, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { createContext, type ReactNode, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useCurrentFrame, useDelayRender, useVideoConfig } from "remotion";
import * as THREE from "three";
import { revisarTomas, sacudida, type Toma, type V3, vistaEn } from "./camara";
import { GradeEffect } from "./color";
import { Pen } from "./gente";
import { LensBlur } from "./lente";
import { crearTonos, dosTonos, enPantalla, LUCES, type Luz, luzDeCarta, type NombreLuz, ponerLuz, type Tonos } from "./luz";
import { InkPass, NOINK, noInkFallback } from "./tinta";

export { bodyFront, bodySide, KID, PARENT, townsfolk } from "./gente";
export { vistaEn } from "./camara";
export type { Toma, V3 } from "./camara";
export { LUCES } from "./luz";
export type { Luz } from "./luz";
export { NOINK as SIN_TINTA } from "./tinta";
export * from "./piezas";
export { Muneco } from "./muneco";
export type { Accion, Cara, Gesto, MunecoProps, Ropa } from "./muneco";
export * from "./animales";
export { Tela } from "./telas";
export type { NombreTela, TelaProps } from "./telas";
export * from "./utileria";

type Ambiente = { luz: Luz; tonos: Tonos };
const Contexto = createContext<Ambiente | null>(null);
export const useAmbiente = () => {
  const a = useContext(Contexto);
  if (!a) throw new Error("mundo3d: esta pieza va dentro de <Mundo>");
  return a;
};
/** segundo actual de la escena */
export const useT = () => useCurrentFrame() / useVideoConfig().fps;

const haciaSol = ([az, el]: [number, number]) => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
};

type Sigue = (t: number) => V3;
type Final = { tinta: number; brillo: number; ligera: boolean };

/** La vista de este momento; con `sigue`, toda la cámara se mueve junto con ese punto. */
const vistaDe = (tomas: Toma[], t: number, sigue?: Sigue) => {
  const v = vistaEn(tomas, t);
  if (!sigue) return v;
  const d = sigue(t), mas = (p: V3): V3 => [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
  return { ...v, en: mas(v.en), mira: mas(v.mira), foco: mas(v.foco) };
};

const Camara = ({ tomas, golpes, sigue }: { tomas: Toma[]; golpes: number[]; sigue?: Sigue }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const t = useT(), { fps } = useVideoConfig();
  useFrame(() => {
    const v = vistaDe(tomas, t, sigue);
    camera.position.set(...v.en);
    camera.fov = v.lente;
    camera.up.set(0, 1, 0);
    camera.lookAt(...v.mira);
    const s = sacudida(golpes, t, fps);
    camera.rotateZ((v.giro * Math.PI) / 180 + s * 0.012);
    camera.rotateX(s * 0.012);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }, -2);
  return null;
};

const Acabado = ({ tomas, tinta, brillo, ligera, sigue }: Final & { tomas: Toma[]; sigue?: Sigue }) => {
  const { gl, scene, camera, size } = useThree();
  const { luz, tonos } = useAmbiente();
  const t = useT();
  const fx = useMemo(() => {
    gl.toneMapping = THREE.NoToneMapping;
    const cam = camera as THREE.PerspectiveCamera;
    const comp = new EffectComposer(gl, { multisampling: ligera ? 2 : 4, frameBufferType: THREE.HalfFloatType });
    const lente = new LensBlur({ maxCoC: 24, nearScale: 1.2, ligera });
    comp.addPass(new RenderPass(scene, cam));
    if (tinta > 0) comp.addPass(new InkPass(scene, cam, { widthNear: 5.1 * tinta, widthFar: 3.3 * tinta }));
    else cam.layers.enable(NOINK);
    const pre = new EffectPass(cam, lente.pre), principal = new EffectPass(cam, lente.main);
    comp.addPass(pre);
    comp.addPass(principal);
    comp.addPass(new EffectPass(
      cam,
      new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: brillo, luminanceThreshold: 1, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
      new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      new GradeEffect(luz.grado),
    ));
    return { comp, lente, pre, principal };
  }, [gl, scene, camera, tinta, brillo, ligera, luz]);
  useLayoutEffect(() => () => fx.comp.dispose(), [fx]);
  useLayoutEffect(() => fx.comp.setSize(size.width, size.height, false), [fx, size]);
  const frente = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      for (const x of Array.isArray(m) ? m : m ? [m] : [])
        if ((x as THREE.MeshLambertMaterial).isMeshLambertMaterial && !x.userData.kaxbe) {
          x.userData.kaxbe = true;
          dosTonos(x as THREE.MeshLambertMaterial, tonos);
        }
    });
    noInkFallback(scene);
    const v = vistaDe(tomas, t, sigue);
    camera.getWorldDirection(frente);
    fx.lente.focus = Math.max(0.3, new THREE.Vector3(...v.foco).sub(camera.position).dot(frente));
    fx.lente.cInf = v.desenfoque;
    fx.principal.enabled = v.desenfoque >= 0.25;
    fx.pre.enabled = fx.principal.enabled && !ligera; // la primera pasada solo afina; sin tarjeta gráfica no vale lo que tarda
    fx.comp.render(0);
  }, 1);
  return null;
};

const Sol = ({ centro, radio }: { centro: V3; radio: number }) => {
  const { luz } = useAmbiente();
  const ref = useRef<THREE.DirectionalLight>(null);
  const [x, y, z] = centro;
  useLayoutEffect(() => {
    const l = ref.current as THREE.DirectionalLight, c = l.shadow.camera;
    l.target.position.set(x, y, z);
    l.target.updateMatrixWorld();
    l.position.copy(haciaSol(luz.sol)).multiplyScalar(radio * 3).add(l.target.position);
    c.left = c.bottom = -radio; c.right = c.top = radio; c.near = 0.1; c.far = radio * 6;
    c.updateProjectionMatrix();
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004; l.shadow.normalBias = radio * 0.0018;
  }, [luz, radio, x, y, z]);
  return <directionalLight ref={ref} castShadow intensity={1} />;
};

const VERT = "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); }";
const Cielo = () => {
  const { luz } = useAmbiente();
  const t = useT();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: VERT,
    uniforms: {
      c: { value: luz.cielo.c.map(enPantalla) }, e: { value: luz.cielo.e }, t: { value: 0 }, estrellas: { value: luz.estrellas },
      sol: { value: haciaSol(luz.sol) }, astro: { value: luz.astro ? enPantalla(luz.astro) : new THREE.Color(0) }, hayAstro: { value: luz.astro ? 1 : 0 },
    },
    fragmentShader: /* glsl */ `
      varying vec3 vD; uniform vec3 c[5]; uniform float e[5]; uniform float t; uniform float estrellas; uniform vec3 sol; uniform vec3 astro; uniform float hayAstro;
      float azar(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vD); float g = degrees(asin(clamp(d.y, -1.0, 1.0))); vec3 k = c[0];
        for (int i = 0; i < 4; i++) k = mix(k, c[i + 1], smoothstep(e[i], e[i + 1], g));
        if (estrellas > 0.0 && d.y > 0.02) {
          vec2 q = vec2(atan(d.x, -d.z) * 34.0, asin(d.y) * 34.0), id = floor(q); float a = azar(id);
          float r = length(fract(q) - vec2(0.25 + 0.5 * azar(id + 7.0), 0.25 + 0.5 * azar(id + 13.0)));
          k += estrellas * step(0.72, a) * smoothstep(0.03 + 0.05 * a * a, 0.0, r) * (0.7 + 0.3 * sin(t * 2.0 + a * 60.0)) * smoothstep(0.02, 0.25, d.y);
        }
        float s = acos(clamp(dot(d, sol), -1.0, 1.0));
        k = mix(k, astro * 1.05, hayAstro * smoothstep(0.052, 0.049, s)); k += hayAstro * astro * 0.16 * exp(-s * 9.0);
        gl_FragColor = vec4(k, 1.0);
      }`,
  }), [luz]);
  mat.uniforms.t.value = t;
  return <mesh material={mat} layers={NOINK} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[1, 32, 24]} /></mesh>;
};

const sinTarjetaGrafica = () => {
  try {
    const g = document.createElement("canvas").getContext("webgl2");
    const x = g?.getExtension("WEBGL_debug_renderer_info");
    return !g || !x || /swiftshader|llvmpipe|software/i.test(String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)));
  } catch { return true; }
};

export type MundoProps = {
  children: ReactNode;
  /** dia, atardecer, noche, interior, cuarto, luna, miedo, o una propia: {...LUCES.noche, sol: [20, 30]} */
  luz?: NombreLuz | Luz;
  camara: Toma[];
  /** punto que la cámara acompaña: (t) => [x, 0, 0]. Las tomas se escriben entonces alrededor de [0, 0, 0] */
  sigue?: Sigue;
  /** segundos en que algo pega y la cámara se sacude */
  golpes?: number[];
  /** grosor de la línea negra del escenario: 1 normal, 0 sin línea */
  tinta?: number;
  /** brillo alrededor de lo que alumbra */
  brillo?: number;
  /** zona con sombras del sol: centro y radio en metros. Más chica, sombras más nítidas */
  sombras?: { centro?: V3; radio?: number };
  /** false para poner tu propio fondo */
  cielo?: boolean;
  /** auto usa menos muestras si el equipo no tiene tarjeta gráfica */
  calidad?: "auto" | "alta" | "ligera";
};

export const Mundo = ({ children, luz = "dia", camara, sigue, golpes = [], tinta = 1, brillo = 0.5, sombras = {}, cielo = true, calidad = "auto" }: MundoProps) => {
  revisarTomas(camara);
  const { width, height } = useVideoConfig();
  const [soft] = useState(sinTarjetaGrafica);
  const l = typeof luz === "string" ? LUCES[luz] : luz;
  if (!l) throw new Error(`mundo3d: no existe la luz "${luz}" (hay: ${Object.keys(LUCES).join(", ")})`);
  const clave = JSON.stringify(l);
  // biome-ignore lint: la clave resume la luz completa
  const amb = useMemo(() => { const tonos = crearTonos(); ponerLuz(tonos, l); return { luz: l, tonos }; }, [clave]);
  const niebla = useMemo(() => enPantalla(l.niebla), [l.niebla]);
  return (
    <ThreeCanvas width={width} height={height} dpr={1} shadows="percentage" gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.1, far: 900 }}>
      <Contexto.Provider value={amb}>
        <fog attach="fog" args={[niebla, l.cerca, l.lejos]} />
        <color attach="background" args={[niebla]} />
        <Camara tomas={camara} golpes={golpes} sigue={sigue} />
        <Sol centro={sombras.centro ?? [0, 0, 0]} radio={sombras.radio ?? 14} />
        {cielo ? <Cielo /> : null}
        {children}
        <Acabado tomas={camara} sigue={sigue} tinta={tinta} brillo={brillo} ligera={calidad === "ligera" || (calidad === "auto" && soft)} />
      </Contexto.Provider>
    </ThreeCanvas>
  );
};

/** Luz cercana: candil, foco, fogata. `parpadeo` 0 a 1. */
export const Lampara = ({ en, color = "#ffb45a", fuerza = 12, alcance = 9, parpadeo = 0 }: { en: V3; color?: string; fuerza?: number; alcance?: number; parpadeo?: number }) => {
  const t = useT();
  const k = 1 + parpadeo * (0.1 * Math.sin(t * 13 + en[0]) + 0.07 * Math.sin(t * 29 + en[2] * 3));
  return <pointLight position={en} color={color} intensity={fuerza * k} distance={alcance} decay={2} />;
};

export type PersonajeProps = {
  /** dibujo de cada cuadro: el contenido de un <svg>, sin la etiqueta de afuera ni la sombra del suelo */
  svg?: (t: number) => string;
  /** o dibujo con la pluma de gente.ts: (p, t) => bodyFront(p, townsfolk(1), {...}) */
  pluma?: (p: Pen, t: number) => void;
  /** recorte del dibujo [x, y, ancho, alto]. Con pluma ya viene puesto */
  vista?: [number, number, number, number];
  /** altura en el dibujo donde pisan los pies; sin ella, el borde de abajo de la vista */
  piso?: number;
  /** metros que mide la vista completa de alto */
  alto?: number;
  /** dónde pisa, en metros. Puede depender del tiempo */
  en: V3 | ((t: number) => V3);
  espejo?: boolean;
  /** inclinación en grados, desde los pies */
  giro?: number;
  /** grosor del contorno, en unidades del dibujo; 0 si el dibujo ya lo trae */
  contorno?: number;
  colorContorno?: string;
  /** mancha de contacto en el suelo */
  sombra?: boolean;
  /** resolución del dibujo en píxeles de alto. Súbela en primeros planos */
  px?: number;
};

const MANCHA = () => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d") as CanvasRenderingContext2D, r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(10,8,20,.62)"); r.addColorStop(0.5, "rgba(10,8,20,.34)"); r.addColorStop(1, "rgba(10,8,20,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

/** Dibujo plano que siempre mira a la cámara, con luz de la escena, contorno y sombra. */
export const Personaje = (p: PersonajeProps) => {
  const { svg, pluma, alto = 1.7, espejo = false, giro = 0, sombra = true, colorContorno = "#241726", px = 1100 } = p;
  if (!svg === !pluma) throw new Error("mundo3d: <Personaje> lleva svg o pluma, uno de los dos");
  if (svg && !p.vista) throw new Error("mundo3d: <Personaje svg> necesita vista={[x, y, ancho, alto]}");
  const [vx, vy, vw, vh] = p.vista ?? [0, 0, 600, 1000];
  const piso = p.piso ?? (pluma ? 975 : vy + vh), contorno = p.contorno ?? (pluma ? 0 : vh * 0.011);
  const { tonos } = useAmbiente();
  const t = useT();
  const { invalidate, camera } = useThree();
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const W = Math.round((px * vw) / vh);

  const pz = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = px;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    // Transparente, pero escribe profundidad: orilla suave y a la vez el desenfoque sabe a qué distancia está.
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, transparent: true, depthWrite: true, side: THREE.DoubleSide });
    mat.userData.kaxbe = true;
    luzDeCarta(mat, tonos);
    const prof = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    return { cv, g: cv.getContext("2d") as CanvasRenderingContext2D, tex, mat, prof };
  }, [W, px, tonos]);
  const mancha = useMemo(MANCHA, []);
  useLayoutEffect(() => () => { pz.tex.dispose(); pz.mat.dispose(); pz.prof.dispose(); }, [pz]);

  const dibujo = svg?.(t);
  useLayoutEffect(() => {
    const { g, tex } = pz, k = px / vh;
    const listo = (pintar: () => void) => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, px); pintar(); tex.needsUpdate = true;
    };
    if (pluma) { listo(() => { g.setTransform(k, 0, 0, k, -vx * k, -vy * k); pluma(new Pen(g), t); }); return; }
    // El contorno sale de la silueta: se quitan las transparencias, se engorda y se pinta de tinta por detrás.
    const s = contorno / 1.5;
    const filtro = contorno > 0
      ? `<filter id="kaxbe-tinta" filterUnits="userSpaceOnUse" x="${vx}" y="${vy}" width="${vw}" height="${vh}" color-interpolation-filters="sRGB"><feComponentTransfer in="SourceAlpha"><feFuncA type="linear" slope="8" intercept="-5"/></feComponentTransfer><feGaussianBlur stdDeviation="${s}"/><feComponentTransfer result="b"><feFuncA type="linear" slope="14" intercept="-.7"/></feComponentTransfer><feFlood flood-color="${colorContorno}"/><feComposite in2="b" operator="in" result="i"/><feMerge><feMergeNode in="i"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
      : "";
    const doc = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${px}" viewBox="${vx} ${vy} ${vw} ${vh}">${filtro}<g${filtro ? ' filter="url(#kaxbe-tinta)"' : ""}>${dibujo}</g></svg>`;
    const espera = delayRender("Dibujando personaje");
    const img = new Image();
    let vivo = true, suelta = false;
    const soltar = () => { if (!suelta) { suelta = true; continueRender(espera); } };
    img.onload = () => {
      if (vivo) { listo(() => g.drawImage(img, 0, 0, W, px)); invalidate(); }
      soltar();
    };
    img.onerror = () => cancelRender(new Error("mundo3d: el SVG de un <Personaje> tiene un error de escritura"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(doc);
    return () => { vivo = false; soltar(); };
  }, [dibujo, pluma, t, pz, W, px, vx, vy, vw, vh, contorno, colorContorno, delayRender, continueRender, cancelRender, invalidate]);

  const u = alto / vh, ref = useRef<THREE.Group>(null);
  const [x, y, z] = typeof p.en === "function" ? p.en(t) : p.en;
  useFrame(() => { ref.current?.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), 0); });
  return (
    <group position={[x, y, z]}>
      {sombra ? (
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={NOINK} renderOrder={1}>
          <planeGeometry args={[vw * u * 0.72, vw * u * 0.3]} />
          <meshBasicMaterial map={mancha} transparent depthWrite={false} fog={false} toneMapped={false} />
        </mesh>
      ) : null}
      <group ref={ref}>
        <group rotation={[0, 0, (giro * Math.PI) / 180]}>
          <mesh material={pz.mat} customDepthMaterial={pz.prof} castShadow receiveShadow layers={NOINK} renderOrder={2} scale={[espejo ? -1 : 1, 1, 1]} position={[0, (piso - vy - vh / 2) * u, 0]}>
            <planeGeometry args={[vw * u, vh * u]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
