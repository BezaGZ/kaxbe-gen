// Muñeco 3D de pocas caras: cuerpo con huesos, manos, cara y gestos. Todo sale de t, sin memoria entre cuadros.
// Guía de uso: references/munecos.md
import { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { V3 } from "./camara";
import { useT } from "./index";
import { azar, bulto } from "./piezas";
import { Tela, type TelaProps } from "./telas";

export type Accion =
  | "quieto" | "platicar" | "saludar" | "senalar" | "pensar" | "encogerse" | "manosCabeza" | "asustarse" | "celebrar"
  | "llorar" | "abrazar" | "caminar" | "correr" | "sentarse" | "acostarse" | "cruzado" | "telefono";
export type Cara = "normal" | "feliz" | "risa" | "triste" | "llanto" | "susto" | "enojo" | "duda" | "sueno" | "dormido" | "pena";
export type Gesto = {
  /** segundo en que empieza */
  t: number;
  /** qué hace el cuerpo. Si falta, sigue con lo anterior */
  hace?: Accion;
  /** qué dice la cara. Si falta, sigue con la anterior */
  cara?: Cara;
  /** a dónde voltea: un punto del lugar, "camara" (de frente) o null para soltar la mirada */
  mira?: V3 | "frente" | null;
  /** cuánto tarda en llegar a la pose (s) */
  tarda?: number;
};
export type Ropa = {
  tipo?: "pijama" | "camiseta" | "camisa" | "vestido" | "saco";
  color?: string; detalle?: string; pantalon?: string; zapatos?: string;
};
export type MunecoProps = {
  /** dónde pisa. Puede depender del tiempo: al caminar, los pasos siguen a la distancia */
  en: V3 | ((t: number) => V3);
  /** hacia dónde da el frente, en grados: 0 a la cámara, 90 a la derecha, -90 a la izquierda; "camino" sigue a sus pasos */
  giro?: number | "camino" | ((t: number) => number);
  gestos?: Gesto[];
  /** ratos en que habla: [[0.2, 1.8], [3, 4]] */
  habla?: [number, number][];
  piel?: string;
  pelo?: "corto" | "tupe" | "rizos" | "largo" | "mono" | "calvo" | "gorra";
  colorPelo?: string;
  bigote?: boolean; barba?: boolean; lentes?: boolean; aretes?: boolean;
  ropa?: Ropa;
  /** metros de alto. 1.75 adulto, 1.2 niño */
  alto?: number;
  /** ancho del cuerpo: 1 normal, 1.35 robusto, 0.85 delgado */
  cuerpo?: number;
  /** altura del asiento al sentarse, o del colchón al acostarse */
  asiento?: number;
  /** cambia parpadeos y pequeños movimientos para que dos muñecos no vayan iguales */
  semilla?: number;
  /** "liso" (de pocas caras) o "tela": ropa tejida, pantalón de mezclilla, pelo de estambre y piel de fieltro */
  acabado?: "liso" | "tela";
  /** con acabado "tela": qué material lleva la ropa. `adorno` le pone grecas del color de `detalle` */
  tejido?: { tipo?: TelaProps["tipo"]; adorno?: boolean };
};

// ---------- pose: solo números, para poder mezclar una con otra ----------
type P3 = [number, number, number];
type Pose = {
  sube: number; tumba: number; dobla: P3; cabeza: P3; hombros: number;
  manoI: P3; manoD: P3; codoI: P3; codoD: P3; palmaI: number; palmaD: number; dedosI: number; dedosD: number;
  pieI: P3; pieD: P3; puntaI: number; puntaD: number;
};
type Gesta = { cejaAlto: number; cejaAng: number; parpado: number; abajo: number; ojo: number; boca: number; curva: number; ancho: number; dientes: number; lagrimas: number; rubor: number };

export const D = Math.PI / 180, s = Math.sin, c = Math.cos;
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const paso = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
export const llega = (x: number) => { const k = cl(x); return k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * c(k * 7.5); }; // llega con un rebote corto
const mezcla = <T,>(a: T, b: T, k: number): T => {
  if (typeof a === "number") return (a + ((b as number) - a) * k) as T;
  if (Array.isArray(a)) return a.map((x, i) => mezcla(x, (b as unknown[])[i], k)) as T;
  return Object.fromEntries(Object.keys(a as object).map((n) => [n, mezcla((a as Record<string, unknown>)[n], (b as Record<string, unknown>)[n], k)])) as T;
};

// Medidas de un adulto de 1.75 m. La mano se pide desde la cadera: x a su izquierda (+), y arriba, z al frente.
const PIERNA = [0.36, 0.36], BRAZO = [0.27, 0.26], CADERA = 0.76, HOMBRO: P3 = [0.185, 0.44, 0], CUELLO = 0.5, NUCA = 0.13;

const base = (t: number, n: number): Pose => {
  const r = s(t * 1.9 + n * 2) * 0.006;
  return {
    sube: r * 0.5, tumba: 0, dobla: [0, 0, s(t * 0.8 + n) * 0.018], cabeza: [0, s(t * 0.6 + n * 3) * 0.06, s(t * 0.75 + n) * 0.03], hombros: r,
    manoI: [0.27, -0.06, 0.06], manoD: [-0.27, -0.06, 0.06], codoI: [0.35, 0, -1], codoD: [-0.35, 0, -1], palmaI: 0, palmaD: 0, dedosI: 0.35, dedosD: 0.35,
    pieI: [0.1, 0, 0.02], pieD: [-0.1, 0, 0.02], puntaI: 0, puntaD: 0,
  };
};
type Datos = { t: number; u: number; n: number; fase: number; asiento: number };
const ciclo = (p: Pose, f: number, zancada: number, alza: number) => {
  const pie = (x: number, g: number): [P3, number] => {
    const k = ((g % 1) + 1) % 1; // 0 a 0.5 en el piso, 0.5 a 1 en el aire
    return k < 0.5 ? [[x, 0, zancada * (0.5 - k * 2)], 0] : [[x, alza * s((k - 0.5) * 2 * Math.PI), zancada * (-0.5 + paso((k - 0.5) * 2))], 0.9 * s((k - 0.5) * 2 * Math.PI) * (k < 0.75 ? 1 : 0.2)];
  };
  [p.pieI, p.puntaI] = pie(0.085, f); [p.pieD, p.puntaD] = pie(-0.085, f + 0.5);
};
const ACCIONES: Record<Accion, (p: Pose, d: Datos) => void> = {
  quieto: () => {},
  platicar: (p, { t, n }) => {
    const a = s(t * 5.1 + n), b = s(t * 3.7 + n * 2 + 1);
    p.manoD = [-0.27 - 0.06 * b, 0.35 + 0.1 * a, 0.28]; p.manoI = [0.27 + 0.06 * a, 0.27 + 0.1 * b, 0.27];
    p.codoD = [-0.35, -1, -0.5]; p.codoI = [0.35, -1, -0.5]; p.palmaD = 1; p.palmaI = 1; p.dedosD = p.dedosI = 0.12;
    p.cabeza = [0.05 * a, 0.12 * b, 0.05 * s(t * 2.9 + n)]; p.dobla[0] = 0.04 + 0.02 * b;
  },
  saludar: (p, { t }) => { p.manoD = [-0.36 + 0.09 * s(t * 11), 0.8, 0.1]; p.codoD = [-1, -0.2, 0]; p.palmaD = 1; p.dedosD = 0; p.cabeza[2] = 0.12; },
  senalar: (p, { u }) => { p.manoD = [-0.22, 0.46, 0.5 + 0.03 * s(cl(u * 3) * Math.PI)]; p.codoD = [-1, -0.6, 0]; p.dedosD = 2; p.dobla[0] = 0.08; },
  pensar: (p, { t }) => { p.manoD = [-0.05, 0.53, 0.18]; p.codoD = [-0.8, -1, 0.3]; p.manoI = [-0.06, 0.18, 0.2]; p.codoI = [1, -0.4, 0]; p.dedosD = 0.8; p.cabeza = [-0.08, 0.2, 0.14 + 0.02 * s(t * 2)]; },
  encogerse: (p, { u }) => { const k = llega(u * 3); p.hombros = 0.05 * k; p.manoD = [-0.4, 0.22, 0.2]; p.manoI = [0.4, 0.22, 0.2]; p.codoD = [-0.3, -1, -0.4]; p.codoI = [0.3, -1, -0.4]; p.palmaD = p.palmaI = 1.6; p.dedosD = p.dedosI = 0; p.cabeza[2] = 0.2; },
  manosCabeza: (p, { t }) => { p.manoD = [-0.215, 0.84, 0.04]; p.manoI = [0.215, 0.84, 0.04]; p.codoD = [-1, 0.1, 0.2]; p.codoI = [1, 0.1, 0.2]; p.palmaD = p.palmaI = 0.4; p.dedosD = p.dedosI = 0.3; p.cabeza = [0.06, 0.12 * s(t * 7), 0]; },
  asustarse: (p, { t, u }) => {
    const salto = u < 0.4 ? s((u / 0.4) * Math.PI) : 0, v = 0.012 * s(t * 47);
    p.sube = salto * 0.16; p.dobla[0] = -0.2; p.hombros = 0.05; p.cabeza = [-0.05, v * 2, 0];
    p.manoD = [-0.34 + v, 0.62, 0.24]; p.manoI = [0.34 + v, 0.62, 0.24]; p.codoD = [-1, -0.8, 0]; p.codoI = [1, -0.8, 0]; p.palmaD = p.palmaI = 1; p.dedosD = p.dedosI = 0;
    p.pieI = [0.17, salto * 0.18, 0.04]; p.pieD = [-0.17, salto * 0.18, 0.04];
  },
  celebrar: (p, { t }) => {
    const b = Math.abs(s(t * 7));
    p.sube = b * 0.1 - 0.02; p.manoD = [-0.3, 0.9 + 0.05 * b, 0.06]; p.manoI = [0.3, 0.9 + 0.05 * b, 0.06]; p.codoD = [-1, 0, 0]; p.codoI = [1, 0, 0]; p.dedosD = p.dedosI = 1;
    p.pieI[1] = p.pieD[1] = b * 0.09; p.cabeza[0] = -0.12;
  },
  llorar: (p, { t }) => {
    const h = s(t * 13) * 0.012 * (0.6 + 0.4 * s(t * 2.3));
    p.dobla[0] = 0.2; p.hombros = 0.03 + h; p.sube = h - 0.02; p.cabeza = [0.16 + h * 3, 0.06 * s(t * 3), 0.05];
    p.manoD = [-0.15, 0.55, 0.23]; p.manoI = [0.15, 0.55, 0.23]; p.codoD = [-0.7, -1, 0.2]; p.codoI = [0.7, -1, 0.2]; p.dedosD = p.dedosI = 1; p.palmaD = p.palmaI = 0.3;
  },
  abrazar: (p, { t, u, n }) => {
    const ap = 0.02 * s(cl(u * 1.4) * Math.PI);
    p.dobla = [0.09 + ap, 0, 0.035 * s(t * 1.7)]; p.cabeza = [0.02, 0, 0.26]; p.hombros = 0.02;
    const y = n % 2 < 1 ? 0.12 : -0.05;
    p.manoD = [0.03, 0.3 + y, 0.44]; p.manoI = [-0.03, 0.27 - y, 0.44]; p.codoD = [-1, 0.1, 0]; p.codoI = [1, 0.1, 0]; p.palmaD = p.palmaI = -1; p.dedosD = p.dedosI = 0.75;
  },
  caminar: (p, { fase }) => {
    const f = fase * 2 * Math.PI; ciclo(p, fase, 0.5, 0.09);
    p.sube = -0.025 + 0.02 * c(f * 2 + 0.6); p.dobla = [0.05, 0.1 * c(f), 0.03 * s(f)];
    p.manoI = [0.25, 0, -0.2 * c(f)]; p.manoD = [-0.25, 0, 0.2 * c(f)];
  },
  correr: (p, { fase }) => {
    const f = fase * 2 * Math.PI; ciclo(p, fase, 0.72, 0.26);
    p.sube = -0.04 + 0.05 * c(f * 2 + 2.4); p.dobla = [0.27, 0.2 * c(f), 0.03 * s(f)]; p.cabeza[0] = -0.2;
    p.manoI = [0.24, 0.24 - 0.12 * c(f), 0.1 - 0.26 * c(f)]; p.manoD = [-0.24, 0.24 + 0.12 * c(f), 0.1 + 0.26 * c(f)];
    p.codoI = [0.6, -0.6, -1]; p.codoD = [-0.6, -0.6, -1]; p.dedosD = p.dedosI = 1;
  },
  sentarse: (p, { asiento, t }) => {
    p.sube = asiento - CADERA + 0.1; p.pieI = [0.12, 0, 0.4]; p.pieD = [-0.12, 0, 0.4];
    p.manoI = [0.13, 0.06, 0.28]; p.manoD = [-0.13, 0.06 + 0.004 * s(t * 2), 0.28]; p.codoI = [1, -0.3, -0.5]; p.codoD = [-1, -0.3, -0.5]; p.dobla[0] = 0.05;
  },
  acostarse: (p, { asiento, t }) => {
    p.sube = asiento - CADERA + 0.13; p.tumba = 1; p.dobla = [0.1 + 0.02 * s(t * 1.6), 0, 0]; p.cabeza = [0.14, 0.12, 0.06];
    p.manoI = [0.1, 0.2, 0.2]; p.manoD = [-0.1, 0.16, 0.2]; p.codoI = [1, 0, 0]; p.codoD = [-1, 0, 0];
  },
  cruzado: (p) => { p.manoD = [0.12, 0.3, 0.23]; p.manoI = [-0.12, 0.24, 0.27]; p.codoD = [-0.7, -0.8, 0.5]; p.codoI = [0.7, -0.8, 0.5]; p.palmaD = p.palmaI = -1; p.dedosD = p.dedosI = 0.7; p.dobla[0] = -0.05; },
  telefono: (p, { t }) => { p.manoD = [-0.09, 0.3, 0.3]; p.codoD = [-1, -1, 0]; p.dedosD = 0.8; p.palmaD = 1.6; p.cabeza = [0.28, -0.06, 0.02 * s(t)]; },
};
const CARAS: Record<Cara, Partial<Gesta>> = {
  normal: {}, feliz: { cejaAlto: 0.012, curva: 0.03, ancho: 1.15, abajo: 0.15 },
  risa: { cejaAlto: 0.02, boca: 0.075, curva: 0.03, ancho: 1.2, dientes: 1, parpado: 0.3, abajo: 0.35 },
  triste: { cejaAng: 0.42, cejaAlto: 0.006, curva: -0.022, ancho: 0.85, parpado: 0.25 },
  llanto: { cejaAng: 0.55, cejaAlto: 0.012, boca: 0.055, curva: -0.03, ancho: 1, parpado: 0.32, abajo: 0.3, lagrimas: 1, rubor: 1, dientes: 0.6 },
  susto: { cejaAlto: 0.05, cejaAng: 0.2, boca: 0.085, ancho: 0.68, ojo: 1.18, parpado: -0.2 },
  enojo: { cejaAng: -0.5, cejaAlto: -0.014, curva: -0.018, ancho: 0.9, parpado: 0.22, abajo: 0.15, rubor: 0.5 },
  duda: { cejaAlto: 0.018, cejaAng: 0.12, curva: -0.006, ancho: 0.65, parpado: 0.12 },
  sueno: { parpado: 0.55, cejaAlto: 0.004, cejaAng: 0.15, curva: -0.005, ancho: 0.75 },
  dormido: { parpado: 1, boca: 0.02, ancho: 0.55, cejaAng: 0.1 },
  pena: { cejaAng: 0.35, cejaAlto: 0.02, curva: 0.014, ancho: 1.05, dientes: 1, boca: 0.022, rubor: 1 },
};
const CARA0: Gesta = { cejaAlto: 0, cejaAng: 0, parpado: 0.08, abajo: 0, ojo: 1, boca: 0, curva: 0.006, ancho: 0.85, dientes: 0, lagrimas: 0, rubor: 0 };

/** Recorre la lista de gestos y mezcla cada uno con el anterior. */
export const mezclarEnTiempo = <T,>(lista: { t: number; tarda?: number }[], t: number, valor: (i: number) => T, dura: number, curva: (x: number) => number): T => {
  let v = valor(0);
  for (let i = 1; i < lista.length && lista[i].t <= t; i++) v = mezcla(v, valor(i), curva((t - lista[i].t) / (lista[i].tarda ?? dura)));
  return v;
};

// ---------- piezas ----------
const Y = new THREE.Vector3(0, 1, 0), v = (p: P3) => new THREE.Vector3(...p);
type Mat = { color: string };
// Con acabado "tela", cada color del muñeco sabe de qué material es; lo demás queda como fieltro.
const Costura = createContext<Record<string, Omit<TelaProps, "color">> | null>(null);
const Piel = ({ color, doble = false }: Mat & { doble?: boolean }) => {
  const telas = useContext(Costura);
  return telas ? <Tela {...(telas[color] ?? { tipo: "fieltro" })} color={color} doble={doble} /> : <meshLambertMaterial color={color} flatShading side={doble ? THREE.DoubleSide : THREE.FrontSide} />;
};
const Parpado = ({ color }: Mat) => (useContext(Costura) ? <Tela tipo="fieltro" color={color} doble /> : <meshLambertMaterial color={color} side={THREE.DoubleSide} />);
/** quita las facetas: junta los puntos repetidos y suaviza */
const alisar = (g: THREE.BufferGeometry) => { g.deleteAttribute("uv"); g.deleteAttribute("normal"); const m = mergeVertices(g, 1e-4); m.computeVertexNormals(); return m; };
export const Tubo = ({ a, b, r, R, color, lados = 7 }: { a: THREE.Vector3; b: THREE.Vector3; r: number; R: number; color: string; lados?: number }) => {
  const d = b.clone().sub(a), largo = Math.max(1e-4, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  const L = useContext(Costura) ? 18 : lados;
  const g = useMemo(() => new THREE.CylinderGeometry(R, r, 1, L), [r, R, L]);
  return <mesh geometry={g} position={a.clone().addScaledVector(d, 0.5)} quaternion={q} scale={[1, largo, 1]} castShadow receiveShadow><Piel color={color} /></mesh>;
};
export const Bola = ({ en, r, color, detalle = 1 }: { en: THREE.Vector3 | P3; r: number | P3; color: string; detalle?: number }) => {
  const fino = useContext(Costura) ? 5 : detalle;
  return <mesh position={en} scale={r} castShadow receiveShadow><icosahedronGeometry args={[1, fino]} /><Piel color={color} /></mesh>;
};
/** codo o rodilla: dos huesos de largo fijo que alcanzan un punto, doblando hacia `polo` */
export const doblar = (a: THREE.Vector3, meta: THREE.Vector3, l1: number, l2: number, polo: THREE.Vector3) => {
  const d = meta.clone().sub(a), dist = cl(d.length(), 0.05, (l1 + l2) * 0.998);
  d.normalize();
  const fin = a.clone().addScaledVector(d, dist);
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize();
  return { medio: a.clone().addScaledVector(d, x).addScaledVector(p, h), fin };
};
const torno = (perfil: [number, number][], lados: number, fondo: number) => {
  const g = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), lados);
  g.scale(1, 1, fondo);
  return g;
};

const Mano = ({ en, desde, dedos, palma, lado, piel }: { en: THREE.Vector3; desde: THREE.Vector3; dedos: number; palma: number; lado: number; piel: string }) => {
  const q = useMemo(() => new THREE.Quaternion(), []);
  const dir = en.clone().sub(desde).normalize();
  q.setFromUnitVectors(Y, dir).multiply(new THREE.Quaternion().setFromAxisAngle(Y, lado * (Math.PI / 2 - palma * (Math.PI / 2))));
  const senala = dedos > 1, cierra = Math.min(1, dedos), apunta = Math.max(0, dedos - 1);
  return (
    <group position={en} quaternion={q}>
      <mesh position={[0, 0.035, 0]} scale={[0.04, 0.048, 0.024]} castShadow><icosahedronGeometry args={[1, 1]} /><Piel color={piel} /></mesh>
      {[-1, 0, 1].map((i) => {
        const k = senala && i === 0 ? 1 - apunta : cierra;
        return (
          <group key={i} position={[i * 0.024, 0.07, 0]} rotation={[k * 1.5, 0, -i * 0.16 * (1 - k)]}>
            <mesh position={[0, 0.024, 0]} castShadow><cylinderGeometry args={[0.0105, 0.0125, 0.05, 5]} /><Piel color={piel} /></mesh>
            <group position={[0, 0.047, 0]} rotation={[k * 1.4, 0, 0]}><mesh position={[0, 0.016, 0]} castShadow><cylinderGeometry args={[0.007, 0.0105, 0.036, 5]} /><Piel color={piel} /></mesh></group>
          </group>
        );
      })}
      <group position={[lado * -0.036, 0.022, 0.004]} rotation={[cierra * 0.7, 0, lado * (0.85 - cierra * 0.5)]}>
        <mesh position={[0, 0.024, 0]} castShadow><cylinderGeometry args={[0.009, 0.0125, 0.052, 5]} /><Piel color={piel} /></mesh>
      </group>
    </group>
  );
};

// La cabeza es una bola de pocas caras: frente ancha, mandíbula más angosta y cara un poco plana.
const RX = 0.162, RY = 0.205, RZ = 0.168;
const cabezaGeo = (lisa: boolean) => {
  const g = new THREE.IcosahedronGeometry(1, lisa ? 9 : 2), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), m = y < 0 ? 1 + y * 0.2 : 1 + y * 0.03;
    p.setXYZ(i, x * RX * m, y * RY, z * RZ * (z > 0 ? 0.94 : 1.03) * (y < 0 ? 1 + y * 0.06 : 1));
  }
  if (lisa) return alisar(g);
  g.computeVertexNormals();
  return g;
};
const frente = (x: number, y: number) => { const m = y < 0 ? 1 + (y / RY) * 0.2 : 1; return RZ * 0.94 * Math.sqrt(Math.max(0.02, 1 - (x / (RX * m)) ** 2 - (y / RY) ** 2)); };

const Boca = ({ g }: { g: Gesta }) => {
  const N = 12, w = 0.056 * g.ancho, y0 = -0.106, ab = Math.max(0.0075, g.boca);
  const capa = (arriba: (k: number) => number, bajo: (k: number) => number, sale: number) => {
    const pos: number[] = [], ind: number[] = [];
    for (let i = 0; i <= N; i++) {
      const k = (i / N) * 2 - 1, x = k * w;
      for (const y of [arriba(k), bajo(k)]) pos.push(x, y, frente(x, y) + sale);
      if (i < N) { const a = i * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const b = new THREE.BufferGeometry();
    b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ind); b.computeVertexNormals();
    return b;
  };
  const sup = (k: number) => y0 + g.curva * (k * k - 0.35) + ab * 0.36 * Math.sqrt(1 - k * k), inf = (k: number) => y0 + g.curva * (k * k - 0.35) - ab * 0.64 * Math.sqrt(1 - k * k);
  const abierta = g.boca > 0.014, d = Math.min(1, g.dientes) * 0.3;
  const m = (color: string) => <meshBasicMaterial color={color} side={THREE.DoubleSide} />;
  return (
    <>
      <mesh geometry={capa(sup, inf, 0.006)}>{m("#4a1420")}</mesh>
      {abierta && d > 0.02 ? <mesh geometry={capa((k) => sup(k * 0.9) - 0.002, (k) => sup(k * 0.9) - (sup(k * 0.9) - inf(k * 0.9)) * d - 0.002, 0.0085)}>{m("#e9e4dc")}</mesh> : null}
      {g.boca > 0.03 ? <mesh geometry={capa((k) => inf(k * 0.6) + g.boca * 0.3 * (1 - k * k), (k) => inf(k * 0.6) + 0.003, 0.0085)} scale={[0.62, 1, 1]}>{m("#c4505c")}</mesh> : null}
    </>
  );
};

const Ojo = ({ lado, g, mira, cierra, piel }: { lado: number; g: Gesta; mira: [number, number]; cierra: number; piel: string }) => {
  const x = lado * 0.062, y = 0.03, r = 0.054 * g.ojo, z = frente(x, y) - 0.012;
  const medio = useMemo(() => new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), []);
  const [a, b] = [mira[0] * 0.5, mira[1] * 0.42], pr = r * 0.84;
  const p: P3 = [s(a) * c(b) * pr, s(b) * pr, c(a) * c(b) * pr];
  return (
    <group position={[x, y, z]}>
      <mesh castShadow><sphereGeometry args={[r, 22, 16]} /><meshLambertMaterial color="#f4f2ee" /></mesh>
      <group position={p} rotation={[-b, a, 0]}>
        <mesh scale={[1, 1, 0.36]}><sphereGeometry args={[r * 0.46, 18, 12]} /><meshBasicMaterial color="#15101a" /></mesh>
        <mesh position={[r * 0.13, r * 0.16, r * 0.12]}><sphereGeometry args={[r * 0.1, 8, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
      </group>
      {/* párpados: dos medias cáscaras que giran sobre el ojo */}
      <mesh geometry={medio} scale={r * 1.1} rotation={[-0.55 + cierra * 1.75, 0, 0]}><Parpado color={piel} /></mesh>
      <mesh geometry={medio} scale={r * 1.055} rotation={[Math.PI + 0.5 - g.abajo * 0.75 - Math.max(0, cierra - 0.6) * 0.9, 0, 0]}><Parpado color={piel} /></mesh>
    </group>
  );
};

const Lagrimas = ({ t, fuerza }: { t: number; fuerza: number }) => (
  <>
    {[-1, 1].flatMap((l) => [0, 1, 2].map((i) => {
      const k = (((t * 1.15 + i / 3 + (l > 0 ? 0.17 : 0)) % 1) + 1) % 1, salta = i === 2;
      const x = l * (0.07 + (salta ? k * 0.13 : 0.012 * k)), y = salta ? 0.0 + 0.1 * k - 0.36 * k * k : -0.02 - 0.17 * k * k;
      const z = salta ? frente(0.07, 0) + 0.02 + k * 0.05 : frente(x, Math.max(y, -0.17)) + 0.008, r = 0.0135 * fuerza * s(cl(k * 5) * Math.PI / 2) * (k > 0.88 ? (1 - k) / 0.12 : 1);
      return r > 0.001 ? <mesh key={`${l}${i}`} position={[x, y, z]} scale={[r, r * 1.5, r]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#8fdcff" /></mesh> : null;
    }))}
  </>
);

const Pelo = ({ tipo, color }: { tipo: NonNullable<MunecoProps["pelo"]>; color: string }) => {
  const lisa = useContext(Costura) !== null;
  const bultos = useMemo(() => [1, 2, 3, 4].map((i) => bulto(i, 0.24, !lisa)), [lisa]);
  // casco: la parte de arriba de la cabeza, un poco más grande y con la orilla recortada en la frente
  const casco = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, lisa ? 11 : 3), p = g.attributes.position as THREE.BufferAttribute, pos: number[] = [];
    for (let i = 0; i < p.count; i += 3) {
      const tri = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(p, i + j));
      const m = tri[0].clone().add(tri[1]).add(tri[2]).divideScalar(3);
      const orilla = m.z > 0.35 ? 0.7 : m.z > -0.1 ? (m.z + 0.1) * 0.5 + 0.12 : tipo === "largo" ? -0.72 : -0.42;
      if (m.y > orilla) for (const q of tri) pos.push(q.x * RX * 1.075, q.y * RY * 1.07 + 0.004, q.z * RZ * (q.z > 0 ? 1.0 : 1.12));
    }
    const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); h.computeVertexNormals();
    return lisa ? alisar(h) : h;
  }, [tipo, lisa]);
  const B = (i: number, en: P3, k: P3, giro: P3 = [0, 0, 0]) => <mesh key={`${en}`} geometry={bultos[i % 4]} position={en} scale={k} rotation={giro} castShadow receiveShadow><Piel color={color} /></mesh>;
  if (tipo === "calvo") return null;
  if (tipo === "gorra") return (
    <>
      <mesh geometry={casco} scale={[1.05, 1.05, 1.05]} castShadow><Piel color={color} doble /></mesh>
      <mesh position={[0, 0.152, 0.185]} rotation={[-0.06, 0, 0]} scale={[0.125, 0.012, 0.11]} castShadow><cylinderGeometry args={[1, 1, 1, 12]} /><Piel color={color} /></mesh>
    </>
  );
  return (
    <>
      <mesh geometry={casco} castShadow receiveShadow><Piel color={color} doble /></mesh>
      {tipo === "corto" ? [B(0, [0.03, 0.17, 0.075], [0.125, 0.055, 0.085], [0.25, 0, -0.14])] : null}
      {tipo === "tupe" ? [B(0, [0, 0.205, 0.045], [0.158, 0.085, 0.14], [-0.12, 0, 0]), B(1, [0.03, 0.262, 0.075], [0.125, 0.066, 0.105], [-0.3, 0.5, -0.16])] : null}
      {tipo === "rizos" ? Array.from({ length: 17 }, (_, i) => {
        const a = i * 2.4, e = 1 - (i / 17) * 0.98, r = Math.sqrt(1 - e * e);
        const z = c(a) * r; return B(i, [s(a) * r * 0.165, 0.045 + e * 0.185 + (z > 0.5 ? 0.075 : 0), z * 0.155 - 0.022], [0.066 + azar(i) * 0.018, 0.064, 0.066], [a, i, 0]);
      }) : null}
      {tipo === "largo" ? [B(0, [0.05, 0.16, 0.085], [0.12, 0.05, 0.075], [0.3, 0, -0.3]), B(1, [-0.075, 0.145, 0.085], [0.075, 0.045, 0.06], [0.3, 0, 0.55]), B(2, [0, -0.12, -0.105], [0.172, 0.26, 0.085]), B(3, [0.148, -0.1, -0.03], [0.045, 0.2, 0.07], [0, 0, 0.06]), B(0, [-0.148, -0.1, -0.03], [0.045, 0.2, 0.07], [0, 0, -0.06])] : null}
      {tipo === "mono" ? [B(0, [0.05, 0.16, 0.085], [0.12, 0.045, 0.07], [0.3, 0, -0.3]), B(1, [-0.07, 0.15, 0.085], [0.075, 0.04, 0.055], [0.3, 0, 0.5]), B(2, [0, 0.27, -0.05], [0.085, 0.08, 0.085])] : null}
    </>
  );
};

export const oscurecer = (color: string, k: number) => `#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;

/** Muñeco completo. Se maneja con `gestos`: una lista de qué hace y qué cara pone en cada segundo. */
export const Muneco = (props: MunecoProps) => {
  const { gestos = [], habla = [], piel = "#e0a070", pelo = "corto", colorPelo = "#2b1d1a", alto = 1.75, cuerpo = 1, asiento = 0.45, semilla = 1 } = props;
  const ropa = { tipo: "camiseta", color: "#3f7fd0", detalle: "#f4efe6", zapatos: "#2b2a33", ...props.ropa } as Required<Ropa>;
  const pantalon = props.ropa?.pantalon ?? (ropa.tipo === "pijama" ? ropa.color : "#38405e");
  gestos.forEach((g, i) => {
    if (i && g.t < gestos[i - 1].t) throw new Error(`muneco: los gestos van en orden de tiempo; revisa el ${i + 1} (t=${g.t})`);
    if (g.hace && !ACCIONES[g.hace]) throw new Error(`muneco: no existe "${g.hace}" (hay: ${Object.keys(ACCIONES).join(", ")})`);
    if (g.cara && !CARAS[g.cara]) throw new Error(`muneco: no existe la cara "${g.cara}" (hay: ${Object.keys(CARAS).join(", ")})`);
  });
  const t = useT(), n = semilla;

  // --- dónde está, hacia dónde va y cuánto ha caminado ---
  const lugar = (k: number): V3 => (typeof props.en === "function" ? props.en(k) : props.en);
  const [x, y, z] = lugar(t);
  let camino = 0;
  if (typeof props.en === "function") {
    let a = lugar(0);
    for (let k = 1; k <= Math.ceil(t * 30); k++) { const b = lugar(Math.min(t, k / 30)); camino += Math.hypot(b[0] - a[0], b[2] - a[2]); a = b; }
  }
  let giro = typeof props.giro === "function" ? props.giro(t) : typeof props.giro === "number" ? props.giro : 0;
  if (props.giro === "camino") {
    // si está parado, conserva el último rumbo (o toma el primero que tenga)
    for (const k of [...Array.from({ length: 120 }, (_, i) => t - i / 20), ...Array.from({ length: 60 }, (_, i) => t + i / 20)]) {
      const a = lugar(k - 0.03), b = lugar(k + 0.03);
      if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.004) { giro = Math.atan2(b[0] - a[0], b[2] - a[2]) / D; break; }
    }
  }

  // --- cuerpo ---
  const cuerpos = [{ t: -9, hace: "quieto" as Accion }, ...gestos.filter((g) => g.hace)] as { t: number; hace: Accion; tarda?: number }[];
  if (cuerpos[1] && cuerpos[1].t <= 0) cuerpos.shift(); // ya empieza en su pose
  const pose = mezclarEnTiempo(cuerpos, t, (i) => {
    const p = base(t, n), g = cuerpos[i], corre = g.hace === "correr";
    const fase = camino > 0.05 ? camino / (alto / 1.75) / (corre ? 1.7 : 1.0) : t * (corre ? 2.1 : 1);
    ACCIONES[g.hace](p, { t, u: t - Math.max(0, g.t), n, fase, asiento: asiento / (alto / 1.75) });
    return p;
  }, 0.32, llega);

  // --- cara ---
  const caras = [{ t: -9, cara: "normal" as Cara }, ...gestos.filter((g) => g.cara)] as { t: number; cara: Cara; tarda?: number }[];
  if (caras[1] && caras[1].t <= 0) caras.shift();
  const g = mezclarEnTiempo(caras, t, (i) => ({ ...CARA0, ...CARAS[caras[i].cara] }), 0.16, paso);
  const hab = habla.find(([a, b]) => t >= a && t <= b);
  if (hab) {
    const orilla = paso((t - hab[0]) / 0.06) * paso((hab[1] - t) / 0.08);
    const sil = Math.abs(s(t * 15.5 + n)) * (0.55 + 0.45 * s(t * 6.3 + n * 2)) + 0.12;
    g.boca = Math.max(g.boca * 0.5, 0) + orilla * (0.012 + 0.05 * Math.max(0, sil)); g.dientes = Math.max(g.dientes, 0.8);
    g.ancho *= 1 - 0.22 * orilla * Math.max(0, s(t * 9.7 + n)); g.cejaAlto += orilla * 0.008 * s(t * 4.1 + n);
  }
  // parpadeo: cada 2.2 a 4 s, en momentos fijos según la semilla
  let abre = 0;
  for (let k = 0, m = 0.7 + azar(n * 3) * 1.6; k < 60 && m < t + 0.2; k++, m += 2.2 + azar(n * 9 + k) * 1.8) { const u = (t - m) / 0.15; if (u > 0 && u < 1) abre = s(u * Math.PI); }
  const cierra = Math.max(g.parpado, abre * 1.0);

  // --- mirada: primero los ojos, luego la cabeza ---
  const miradas = [{ t: -9, mira: null as Gesto["mira"] }, ...gestos.filter((q) => q.mira !== undefined)] as { t: number; mira: Gesto["mira"]; tarda?: number }[];
  if (miradas[1] && miradas[1].t <= 0) miradas.shift();
  const E = alto / 1.75, alturaOjos = y + (CADERA + pose.sube + CUELLO + NUCA + 0.2) * E;
  const angulo = (i: number): [number, number, number] => {
    const m = miradas[i].mira;
    if (!m) return [0, 0, 0];
    if (m === "frente") return [-giro * D, 0, 1];
    const a = Math.atan2(m[0] - x, m[2] - z) - giro * D, d = Math.hypot(m[0] - x, m[2] - z);
    return [Math.atan2(s(a), c(a)), Math.atan2(m[1] - alturaOjos, Math.max(0.2, d)), 1];
  };
  const vaCabeza = mezclarEnTiempo(miradas, t, angulo, 0.35, paso), vaOjos = mezclarEnTiempo(miradas, t, angulo, 0.12, paso);
  const yaw = cl(vaCabeza[0] * 0.75, -1.15, 1.15), pit = cl(vaCabeza[1] * 0.7, -0.5, 0.6);
  const nervio = 0.1 * (azar(Math.floor(t * 1.3 + n) + n * 5) - 0.5);
  const ojos: [number, number] = [cl((vaOjos[0] - yaw) * 1.6 + nervio, -0.95, 0.95), cl((vaOjos[1] - pit) * 1.6 + nervio * 0.5, -0.9, 0.9)];

  // --- huesos ---
  const cadera = new THREE.Vector3(0, CADERA + pose.sube, 0);
  const tronco = new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.dobla[0], pose.dobla[1], pose.dobla[2]));
  const T = (p: P3) => v(p).applyQuaternion(tronco).add(cadera);
  const an = 0.85 + 0.15 * cuerpo, hombro = (l: number) => T([l * HOMBRO[0] * an, HOMBRO[1] + pose.hombros, 0]);
  const brazo = (l: number, m: P3, codo: P3) => { const h = hombro(l); return { h, ...doblar(h, T(m), BRAZO[0], BRAZO[1], v(codo).applyQuaternion(tronco)) }; };
  const BI = brazo(1, pose.manoI, pose.codoI), BD = brazo(-1, pose.manoD, pose.codoD);
  const pierna = (l: number, p: P3, punta: number) => {
    const h = cadera.clone().add(new THREE.Vector3(l * 0.078 * an, -0.02, 0));
    // acostado, las piernas siguen al cuerpo en vez de buscar el piso
    const meta = new THREE.Vector3(p[0], p[1] + 0.075 * (1 - pose.tumba) + pose.tumba * (pose.sube + 0.03), p[2]);
    return { h, punta, ...doblar(h, meta, PIERNA[0], PIERNA[1], new THREE.Vector3(l * 0.12, 0, 1)) };
  };
  const PI = pierna(1, pose.pieI, pose.puntaI), PD = pierna(-1, pose.pieD, pose.puntaD);

  const deTela = props.acabado === "tela", tj = props.tejido?.tipo ?? "punto", grecas = props.tejido?.adorno ?? false;
  const costura = useMemo(() => (deTela ? {
    [ropa.zapatos]: { tipo: "fieltro" as const }, [colorPelo]: { tipo: "estambre" as const }, [oscurecer(colorPelo, 0.8)]: { tipo: "estambre" as const },
    [pantalon]: { tipo: "mezclilla" as const }, [ropa.detalle]: { tipo: tj }, [ropa.color]: { tipo: tj, adorno: grecas, color2: ropa.detalle },
  } : null), [deTela, tj, grecas, ropa.zapatos, ropa.detalle, ropa.color, pantalon, colorPelo]);
  const larga = ropa.tipo !== "camiseta" && ropa.tipo !== "vestido", W = cuerpo;
  const geo = useMemo(() => ({
    cabeza: cabezaGeo(deTela),
    tronco: torno([[0.001, -0.06], [0.115 * W, -0.05], [0.128 * W, 0.06], [0.128 * W + (W - 1) * 0.05, 0.2], [0.158 * (0.6 + 0.4 * W), 0.36], [0.13, 0.445], [0.07, 0.485], [0.045, 0.495]], deTela ? 36 : 10, 0.74),
    falda: torno([[0.12 * W, 0.12], [0.15 * W, 0], [0.2 * W, -0.16], [0.245 * W, -0.32], [0.001, -0.3]], deTela ? 40 : 11, 0.86),
  }), [W, deTela]);
  const oreja = [-1, 1].map((l) => <Bola key={l} en={[l * RX * 0.99, -0.005, -0.012]} r={[0.022, 0.042, 0.03]} color={piel} />);
  const nuca = new THREE.Vector3(0, CUELLO + NUCA, 0.012);
  const cejas = [-1, 1].map((l) => {
    const cx = l * 0.064, cy = 0.104 + g.cejaAlto;
    return <mesh key={l} position={[cx, cy, frente(cx, Math.min(cy, 0.14)) + 0.018]} rotation={[-0.25, l * 0.35, -l * (g.cejaAng - 0.06)]} castShadow><boxGeometry args={[0.082, 0.025, 0.024]} /><Piel color={oscurecer(colorPelo, 0.8)} /></mesh>;
  });
  const pie = (P: typeof PI, l: number) => (
    <group key={l} position={P.fin} rotation={[P.punta, l * 0.16, 0]}>
      <mesh position={[0, -0.032, 0.05]} scale={[0.056, 0.046, 0.115]} castShadow receiveShadow><icosahedronGeometry args={[1, 1]} /><Piel color={ropa.zapatos} /></mesh>
    </group>
  );
  const manga = (B: typeof BI, l: number) => {
    const punta = B.medio.clone().lerp(B.fin, 0.86);
    return (
      <group key={l}>
        <Bola en={B.h} r={0.066} color={ropa.color} />
        <Tubo a={B.h} b={larga ? B.medio : B.h.clone().lerp(B.medio, 0.62)} R={larga ? 0.048 : 0.062} r={0.06} color={ropa.color} />
        {larga ? <><Bola en={B.medio} r={0.047} color={ropa.color} /><Tubo a={B.medio} b={punta} r={0.046} R={0.049} color={ropa.color} /><Tubo a={punta} b={B.medio.clone().lerp(B.fin, 0.95)} r={0.053} R={0.053} color={ropa.detalle} /></>
          : <><Tubo a={B.h} b={B.medio} r={0.036} R={0.031} color={piel} /><Bola en={B.medio} r={0.032} color={piel} /></>}
        <Tubo a={B.medio} b={B.fin} r={0.03} R={0.024} color={piel} />
        <Mano en={B.fin} desde={B.medio} dedos={l > 0 ? pose.dedosI : pose.dedosD} palma={l > 0 ? pose.palmaI : pose.palmaD} lado={l} piel={piel} />
      </group>
    );
  };
  const corta = ropa.tipo === "vestido";
  const pie0 = (P: typeof PI, l: number) => (
    <group key={l}>
      <Bola en={P.h} r={0.083 * an} color={corta ? piel : pantalon} />
      <Tubo a={P.h} b={P.medio} r={0.081 * an} R={corta ? 0.044 : 0.062} color={corta ? piel : pantalon} />
      <Bola en={P.medio} r={corta ? 0.043 : 0.061} color={corta ? piel : pantalon} />
      <Tubo a={P.medio} b={P.fin.clone().lerp(P.medio, corta ? 0 : 0.1)} r={corta ? 0.041 : 0.06} R={corta ? 0.03 : 0.062} color={corta ? piel : pantalon} />
      <Tubo a={P.medio} b={P.fin} r={0.032} R={0.03} color={piel} />
      {pie(P, l)}
    </group>
  );
  const conBotones = ropa.tipo === "pijama" || ropa.tipo === "camisa" || ropa.tipo === "saco";
  const pecho = (yy: number) => 0.74 * (0.13 * W + (yy > 0.2 ? (yy - 0.2) * 0.17 : 0)) + 0.004 + (W - 1) * 0.03;

  return (
    <Costura.Provider value={costura}>
    <group position={[x, y, z]} rotation={[0, giro * D, 0]} scale={E}>
      <group position={cadera} rotation={[-pose.tumba * Math.PI / 2, 0, 0]}>
        <group position={cadera.clone().negate()}>
          {pie0(PI, 1)}{pie0(PD, -1)}
          <Bola en={cadera.clone().add(new THREE.Vector3(0, 0, 0))} r={[0.135 * W, 0.09, 0.1 * W]} color={corta ? ropa.color : pantalon} />
          <group position={cadera} quaternion={tronco}>
            <mesh geometry={geo.tronco} castShadow receiveShadow><Piel color={ropa.color} /></mesh>
            {corta ? <mesh geometry={geo.falda} castShadow receiveShadow><Piel color={ropa.color} doble /></mesh> : null}
            {conBotones ? (
              <>
                {[0.02, 0.12, 0.22, 0.31].map((yy) => <mesh key={yy} position={[0, yy, pecho(yy) + 0.002]} scale={[1, 1, 0.5]}><icosahedronGeometry args={[0.0125, 1]} /><Piel color={ropa.detalle} /></mesh>)}
                {[-1, 1].map((l) => <mesh key={l} position={[l * 0.05, 0.435, 0.088]} rotation={[-0.62, l * 0.3, l * -0.75]} castShadow><boxGeometry args={[0.052, 0.115, 0.013]} /><Piel color={ropa.detalle} /></mesh>)}
                <mesh position={[0, 0.482, 0]} scale={[1, 1, 0.88]}><cylinderGeometry args={[0.062, 0.082, 0.045, 10, 1, true]} /><Piel color={ropa.detalle} doble /></mesh>
              </>
            ) : <mesh position={[0, 0.478, 0]} scale={[1, 1, 0.88]}><cylinderGeometry args={[0.058, 0.076, 0.03, 10]} /><Piel color={ropa.detalle} /></mesh>}
            <Tubo a={new THREE.Vector3(0, CUELLO - 0.06, 0)} b={nuca.clone().add(new THREE.Vector3(0, 0.05, 0))} r={0.047} R={0.042} color={oscurecer(piel, 0.9)} lados={8} />
            <group position={nuca} rotation={[pose.cabeza[0] - pit * vaCabeza[2], pose.cabeza[1] * (1 - 0.7 * vaCabeza[2]) + yaw, pose.cabeza[2], "YXZ"]}>
              <group position={[0, 0.155, 0.02]}>
                <mesh geometry={geo.cabeza} castShadow receiveShadow><Piel color={piel} /></mesh>
                {oreja}
                <mesh position={[0, -0.03, frente(0, -0.03) + 0.008]} rotation={[0.25, 0, 0]} scale={[0.024, 0.036, 0.034]} castShadow><icosahedronGeometry args={[1, 1]} /><Piel color={oscurecer(piel, 0.96)} /></mesh>
                {[-1, 1].map((l) => <Ojo key={l} lado={l} g={g} mira={ojos} cierra={cierra} piel={oscurecer(piel, 0.93)} />)}
                {cejas}
                <Boca g={g} />
                {g.rubor > 0.05 ? [-1, 1].map((l) => <mesh key={l} position={[l * 0.095, -0.05, frente(0.095, -0.05) + 0.002]} rotation={[0.1, l * 0.75, 0]} scale={[0.032, 0.02, 0.004]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#e2606a" transparent opacity={0.5 * g.rubor} depthWrite={false} /></mesh>) : null}
                {g.lagrimas > 0.05 ? <Lagrimas t={t} fuerza={g.lagrimas} /> : null}
                {props.bigote ? [-1, 1].map((l) => <mesh key={l} position={[l * 0.03, -0.073, frente(0.03, -0.073) + 0.008]} rotation={[0, l * 0.3, -l * 0.28]} scale={[0.036, 0.014, 0.014]} castShadow><icosahedronGeometry args={[1, 1]} /><Piel color={colorPelo} /></mesh>) : null}
                {props.barba ? <Bola en={[0, -0.188, 0.095]} r={[0.05, 0.04, 0.042]} color={colorPelo} /> : null}
                {props.lentes ? [-1, 1].map((l) => <mesh key={l} position={[l * 0.064, 0.03, frente(0.062, 0.03) + 0.048]}><torusGeometry args={[0.056, 0.006, 6, 20]} /><meshLambertMaterial color="#22202a" /></mesh>) : null}
                {props.aretes ? [-1, 1].map((l) => <Bola key={l} en={[l * RX * 1.03, -0.058, -0.008]} r={0.014} color="#f2c14e" />) : null}
                <Pelo tipo={pelo} color={colorPelo} />
              </group>
            </group>
          </group>
          {manga(BI, 1)}{manga(BD, -1)}
        </group>
      </group>
    </group>
    </Costura.Provider>
  );
};
