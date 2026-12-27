// Animales 3D de pocas caras, del mismo estilo que los muñecos. Caben en una mano o cargan un pueblo encima: solo cambia `alto`.
// Guía de uso: references/animales.md
import { type ReactNode, useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "./camara";
import { useT } from "./index";
import { Bola, cl, D, doblar, llega, mezclarEnTiempo, oscurecer, paso, Tubo } from "./muneco";
import { azar } from "./piezas";

export type AccionAnimal = "quieto" | "caminar" | "sentarse" | "echarse" | "saltar" | "rascarse" | "sacudirse" | "escarbar" | "celebrar";
export type CaraAnimal = "normal" | "feliz" | "triste" | "susto" | "enojo" | "duda" | "dormido";
export type GestoAnimal = { t: number; hace?: AccionAnimal; cara?: CaraAnimal; mira?: V3 | "frente" | null; tarda?: number };
export type AnimalProps = {
  tipo: "perro" | "gato" | "pato" | "gallina" | "rana" | "cubito";
  /** dónde pisa. Puede depender del tiempo: al caminar, los pasos siguen a la distancia */
  en: V3 | ((t: number) => V3);
  /** grados: 0 a la cámara, 90 a la derecha, -90 a la izquierda; o función de t */
  giro?: number | ((t: number) => number);
  /** metros de alto, de las patas a la cabeza. Perro 0.7, pato 0.5; un gigante, 60 */
  alto?: number;
  color?: string;
  /** hocico, panza y puntas */
  detalle?: string;
  collar?: string;
  gestos?: GestoAnimal[];
  habla?: [number, number][];
  /** 0 a 1: menea la cola aunque esté dormido */
  menea?: number;
  semilla?: number;
  /** lo que va montado en el lomo, en metros desde donde pisa el animal: respira y se sacude con él. Ver `alturaLomo` */
  children?: ReactNode;
};

type P3 = [number, number, number];
type Pose = { sube: number; cabeceo: number; rueda: number; vira: number; cabeza: P3; baja: number; pies: P3[]; cola: number; alas: number };
type Gesta = { parpado: number; abajo: number; ojo: number; boca: number; ceja: number };
const s = Math.sin, c = Math.cos;
const COLORES: Record<AnimalProps["tipo"], [string, string]> = {
  perro: ["#d99a55", "#f6e3c4"], gato: ["#7f8496", "#eef0f4"], pato: ["#fbf7ee", "#f39a2b"], gallina: ["#c9683a", "#f2b632"], rana: ["#58b947", "#d9efa0"], cubito: ["#3fa66b", "#14191d"],
};
const ALTOS: Record<AnimalProps["tipo"], number> = { perro: 0.7, gato: 0.42, pato: 0.55, gallina: 0.5, rana: 0.3, cubito: 0.5 };
const CARAS: Record<CaraAnimal, Gesta> = {
  normal: { parpado: -0.22, abajo: 0, ojo: 1, boca: 0, ceja: 0 }, feliz: { parpado: -0.2, abajo: 0.4, ojo: 1, boca: 0.45, ceja: 0.05 },
  triste: { parpado: 0.2, abajo: 0, ojo: 1, boca: 0, ceja: 0.45 }, susto: { parpado: -0.5, abajo: 0, ojo: 1.22, boca: 0.75, ceja: 0.25 },
  enojo: { parpado: 0.34, abajo: 0.2, ojo: 0.95, boca: 0.1, ceja: -0.5 }, duda: { parpado: 0.12, abajo: 0, ojo: 1, boca: 0, ceja: 0.15 },
  dormido: { parpado: 1, abajo: 0, ojo: 1, boca: 0.06, ceja: 0 },
};
const CUATRO = (tipo: AnimalProps["tipo"]) => tipo === "perro" || tipo === "gato";

// Patas en reposo. Cuadrúpedos: delanteras y traseras; los demás usan las dos primeras (rana y cubito, según su cuerpo).
const PIES: Record<string, P3[]> = {
  cuatro: [[0.11, 0, 0.17], [-0.11, 0, 0.17], [0.115, 0, -0.33], [-0.115, 0, -0.33]],
  ave: [[0.085, 0, 0.02], [-0.085, 0, 0.02]],
  rana: [[0.2, 0, 0.24], [-0.2, 0, 0.24], [0.33, 0, 0.02], [-0.33, 0, 0.02]],
  cubito: [[0.2, 0, 0.12], [-0.2, 0, 0.12], [0.2, 0, -0.12], [-0.2, 0, -0.12]],
};
const familia = (t: AnimalProps["tipo"]) => (CUATRO(t) ? "cuatro" : t === "pato" || t === "gallina" ? "ave" : t);

const base = (t: number, n: number, fam: string): Pose => ({
  sube: 0.006 * s(t * 1.7 + n), cabeceo: 0, rueda: 0, vira: 0, cabeza: [0, 0.07 * s(t * 0.6 + n * 3), 0.04 * s(t * 0.8 + n)], baja: 0,
  pies: PIES[fam].map((p) => [...p] as P3), cola: 0.35 * s(t * 5 + n), alas: 0,
});
type Datos = { t: number; u: number; fase: number; fam: string };
const HACE: Record<AccionAnimal, (p: Pose, d: Datos) => void> = {
  quieto: () => {},
  caminar: (p, { fase, fam }) => {
    const largo = fam === "cuatro" ? 0.3 : 0.22;
    p.pies.forEach((q, i) => {
      const k = (((fase + (i === 0 || i === 3 ? 0 : 0.5)) % 1) + 1) % 1; // las patas cruzadas van juntas
      if (k < 0.5) q[2] += largo * (0.5 - k * 2);
      else { q[2] += largo * (-0.5 + paso((k - 0.5) * 2)); q[1] += 0.09 * s((k - 0.5) * 2 * Math.PI); }
    });
    const f = fase * 2 * Math.PI;
    p.sube += 0.018 * c(f * 2); p.rueda = (fam === "ave" || fam === "cubito" ? 0.13 : 0.03) * s(f); p.cabeza[0] = 0.07 * c(f * 2);
  },
  sentarse: (p, { fam }) => {
    if (fam === "cuatro") { p.cabeceo = -0.62; p.sube -= 0.1; p.cabeza[0] = 0.55; p.pies[2] = [0.16, 0, -0.1]; p.pies[3] = [-0.16, 0, -0.1]; }
    else if (fam === "ave") { p.sube -= 0.15; p.pies = [[0.1, 0.05, 0.24], [-0.1, 0.05, 0.24]]; }
  },
  echarse: (p, { t, fam }) => {
    p.sube += 0.012 * s(t * 1.3); p.cola = 0.1 * s(t * 0.9);
    if (fam === "cuatro") { p.sube -= 0.29; p.baja = 0.12; p.cabeza = [0.1, 0, 0.05]; p.pies = [[0.13, 0, 0.42], [-0.13, 0, 0.42], [0.2, 0, -0.12], [-0.2, 0, -0.12]]; }
    else { p.sube -= fam === "ave" ? 0.2 : 0.06; p.cabeza[0] = 0.3; }
  },
  saltar: (p, { t }) => { const k = (t * 1.9) % 1, h = k < 0.7 ? s((k / 0.7) * Math.PI) : 0; p.sube += 0.3 * h - 0.04 * (1 - h); p.pies.forEach((q) => { q[1] += 0.28 * h; }); p.alas = h; p.cabeceo = -0.12 * h; },
  rascarse: (p, d) => {
    HACE.sentarse(p, d);
    const r = s(d.t * 38);
    if (d.fam === "cuatro") { p.pies[2] = [0.3, 0.5 + 0.05 * r, 0.14 + 0.05 * r]; p.rueda = -0.12; p.cabeza = [0.45, 0.25, 0.4 + 0.05 * r]; } else p.alas = 0.4 + 0.3 * r;
  },
  sacudirse: (p, { t }) => { p.rueda = 0.2 * s(t * 30); p.cabeza = [0, 0, -0.45 * s(t * 30 - 0.7)]; p.cola = s(t * 30); p.alas = 0.3 + 0.3 * s(t * 26); },
  escarbar: (p, { t, fam }) => {
    const r = s(t * 15);
    if (fam === "cuatro") { p.cabeceo = 0.24; p.cabeza[0] = 0.4; p.baja = 0.08; p.pies[0][2] += 0.07 + 0.11 * r; p.pies[1][2] += 0.07 - 0.11 * r; p.pies[0][1] += 0.06 * Math.max(0, c(t * 15)); p.pies[1][1] += 0.06 * Math.max(0, -c(t * 15)); p.cola = s(t * 13); }
    else { const k = Math.abs(s(t * 6.5)); p.cabeceo = 0.25 + 0.6 * k; p.cabeza[0] = 0.3 + 0.35 * k; p.pies[0][2] += 0.07 * r; p.pies[1][2] -= 0.07 * r; p.alas = 0.15 * k; }
  },
  celebrar: (p, { t }) => { const b = Math.abs(s(t * 7.5)); p.sube += 0.08 * b; p.pies.forEach((q) => { q[1] += 0.07 * b; }); p.alas = 0.5 + 0.5 * s(t * 22); p.cola = s(t * 20); p.cabeza[0] = -0.12; },
};

const LOMO = { y: 0.5, centro: -0.1, medida: [0.21, 0.2, 0.37] as P3 };
/** Altura (m) del lomo de un perro o gato de ese `alto`, en un punto x, z medido desde donde pisa. Sirve para apoyar casas o gente en `children`. */
export const alturaLomo = (alto: number, x: number, z: number) => {
  const [a, b, d] = LOMO.medida, q = 1 - (x / alto / a) ** 2 - ((z / alto - LOMO.centro) / d) ** 2;
  return (LOMO.y + b * Math.sqrt(Math.max(0, q))) * alto;
};

const Ojo = ({ en, r, g, mira, cierra, piel, afuera = 0 }: { en: P3; r: number; g: Gesta; mira: [number, number]; cierra: number; piel: string; afuera?: number }) => {
  const medio = useMemo(() => new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), []);
  const R = r * g.ojo, a = mira[0] * 0.5 - afuera * 0.6, b = mira[1] * 0.42, pr = R * 0.84;
  return (
    <group position={en} rotation={[0, afuera, 0]}>
      <mesh castShadow><sphereGeometry args={[R, 22, 16]} /><meshLambertMaterial color="#f7f5f0" /></mesh>
      <group visible={cierra < 0.85} position={[s(a) * c(b) * pr, s(b) * pr, c(a) * c(b) * pr]} rotation={[-b, a, 0]}>
        <mesh scale={[1, 1, 0.36]}><sphereGeometry args={[R * 0.56, 18, 12]} /><meshBasicMaterial color="#15101a" /></mesh>
        <mesh position={[R * 0.15, R * 0.18, R * 0.14]}><sphereGeometry args={[R * 0.12, 8, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
      </group>
      <mesh geometry={medio} scale={R * 1.13} rotation={[-0.55 + cierra * 1.75, 0, 0]}><meshLambertMaterial color={piel} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={medio} scale={R * 1.15} rotation={[Math.PI + 0.5 - g.abajo * 0.8 - Math.max(0, cierra - 0.6) * 0.9, 0, 0]}><meshLambertMaterial color={piel} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

/** Animal completo. Se maneja con `gestos`, igual que un Muneco. */
export const Animal = (props: AnimalProps) => {
  const { tipo, gestos = [], habla = [], semilla: n = 1, alto = ALTOS[tipo] } = props;
  if (!COLORES[tipo]) throw new Error(`animal: no existe el tipo "${tipo}" (hay: ${Object.keys(COLORES).join(", ")})`);
  gestos.forEach((g, i) => {
    if (i && g.t < gestos[i - 1].t) throw new Error(`animal: los gestos van en orden de tiempo; revisa el ${i + 1} (t=${g.t})`);
    if (g.hace && !HACE[g.hace]) throw new Error(`animal: no existe "${g.hace}" (hay: ${Object.keys(HACE).join(", ")})`);
    if (g.cara && !CARAS[g.cara]) throw new Error(`animal: no existe la cara "${g.cara}" (hay: ${Object.keys(CARAS).join(", ")})`);
  });
  const color = props.color ?? COLORES[tipo][0], det = props.detalle ?? COLORES[tipo][1], fam = familia(tipo), t = useT();
  const lento = alto > 6 ? 0.45 : 1; // un gigante se mueve despacio: así se nota su peso

  const lugar = (k: number): V3 => (typeof props.en === "function" ? props.en(k) : props.en);
  const [x, y, z] = lugar(t);
  let camino = 0;
  if (typeof props.en === "function") {
    let a = lugar(0);
    for (let k = 1; k <= Math.ceil(t * 30); k++) { const b = lugar(Math.min(t, k / 30)); camino += Math.hypot(b[0] - a[0], b[2] - a[2]); a = b; }
  }
  const giro = typeof props.giro === "function" ? props.giro(t) : props.giro ?? 0;

  const lista = <T,>(primero: T, resto: T[]) => { const l = [primero, ...resto] as (T & { t: number })[]; if (l[1] && l[1].t <= 0) l.shift(); return l; };
  const cuerpos = lista({ t: -9, hace: "quieto" as AccionAnimal }, gestos.filter((g) => g.hace) as { t: number; hace: AccionAnimal }[]);
  const p = mezclarEnTiempo(cuerpos, t, (i) => {
    const q = base(t * lento, n, fam), g = cuerpos[i];
    HACE[g.hace](q, { t: t * lento, u: t - Math.max(0, g.t), fase: camino > 0.02 ? camino / alto / 0.6 : t * 1.7 * lento, fam });
    return q;
  }, 0.32 / lento, llega);
  if (props.menea) p.cola = props.menea * 1.3 * s(t * 7 * lento);
  const caras = lista({ t: -9, cara: "normal" as CaraAnimal }, gestos.filter((g) => g.cara) as { t: number; cara: CaraAnimal }[]);
  const g = mezclarEnTiempo(caras, t, (i) => ({ ...CARAS[caras[i].cara] }), 0.18, paso);
  const hab = habla.find(([a, b]) => t >= a && t <= b);
  if (hab) g.boca = Math.max(g.boca * 0.4, paso((t - hab[0]) / 0.06) * paso((hab[1] - t) / 0.08) * (0.2 + 0.8 * Math.abs(s(t * 14 + n))));
  let abre = 0;
  for (let k = 0, m = 0.8 + azar(n * 5) * 1.8; k < 60 && m < t + 0.2; k++, m += 2.4 + azar(n * 7 + k) * 2) { const u = (t - m) / 0.16; if (u > 0 && u < 1) abre = s(u * Math.PI); }
  const cierra = Math.max(g.parpado, abre);

  const miradas = lista({ t: -9, mira: null as GestoAnimal["mira"] }, gestos.filter((q) => q.mira !== undefined) as { t: number; mira: GestoAnimal["mira"] }[]);
  const angulo = (i: number): P3 => {
    const m = miradas[i].mira;
    if (!m) return [0, 0, 0];
    if (m === "frente") return [-giro * D, 0, 1];
    const a = Math.atan2(m[0] - x, m[2] - z) - giro * D;
    return [Math.atan2(s(a), c(a)), Math.atan2(m[1] - y - alto * 0.85, Math.max(0.2, Math.hypot(m[0] - x, m[2] - z))), 1];
  };
  const va = mezclarEnTiempo(miradas, t, angulo, 0.35, paso), ve = mezclarEnTiempo(miradas, t, angulo, 0.12, paso);
  const yaw = cl(va[0] * 0.75, -1.2, 1.2), pit = cl(va[1] * 0.7, -0.6, 0.6);
  const mira: [number, number] = [cl((ve[0] - yaw) * 1.6 + 0.1 * (azar(Math.floor(t * 1.2 + n)) - 0.5), -0.95, 0.95), cl((ve[1] - pit) * 1.6, -0.9, 0.9)];

  // --- armazón: el cuerpo gira en su centro y las patas buscan el piso ---
  const H = fam === "cuatro" ? 0.5 : fam === "ave" ? 0.36 : fam === "rana" ? 0.34 : 0.5;
  const centro = new THREE.Vector3(0, H + p.sube, 0), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.cabeceo, p.vira, p.rueda));
  const V = (a: P3) => new THREE.Vector3(...a).applyQuaternion(q).add(centro);
  const det2 = alto > 6 ? 3 : 2;
  const cabeza: P3 = [p.cabeza[0] - pit, p.cabeza[1] * (1 - 0.7 * va[2]) + yaw, p.cabeza[2]];
  const cejas = (en: P3, w: number) => (Math.abs(g.ceja) > 0.08 && alto < 6 ? [-1, 1].map((l) => <mesh key={l} position={[l * en[0], en[1], en[2]]} rotation={[-0.2, l * 0.3, -l * g.ceja]}><boxGeometry args={[w, w * 0.26, w * 0.3]} /><meshLambertMaterial color={oscurecer(color, 0.45)} flatShading /></mesh>) : null);
  const patas = (r: number, l1: number, polo: number, raiz: P3[], pata: string, pie: (i: number, fin: THREE.Vector3) => ReactNode) => p.pies.map((m, i) => {
    const a = V(raiz[i]), atras = i > 1, o = doblar(a, new THREE.Vector3(m[0], m[1] + r * 0.8, m[2]), l1, l1, new THREE.Vector3(0, 0, atras ? polo : -polo * 0.6));
    return <group key={i}><Tubo a={a} b={o.medio} r={r * 0.95} R={r * (atras ? 1.5 : 1.15)} color={pata} /><Bola en={o.medio} r={r * 0.98} color={pata} /><Tubo a={o.medio} b={o.fin} r={r * 0.8} R={r * 0.95} color={pata} />{pie(i, o.fin)}</group>;
  });

  let cuerpo: ReactNode = null, miembros: ReactNode = null;
  if (fam === "cuatro") {
    const gato = tipo === "gato", N = gato ? 7 : 5, largo = gato ? 0.085 : 0.075;
    miembros = patas(0.045, 0.25, 1, [[0.11, -0.04, 0.17], [-0.11, -0.04, 0.17], [0.115, -0.04, -0.33], [-0.115, -0.04, -0.33]], color, (i, f) => <Bola en={f.clone().add(new THREE.Vector3(0, -0.012, 0.03))} r={[0.055, 0.04, 0.075]} color={det} />);
    let punta = new THREE.Vector3(0, 0.08, -0.43), a = gato ? 0.5 : 0.75;
    const cola = Array.from({ length: N }, (_, i) => {
      const w = p.cola * (0.25 + i * 0.22), b = punta.clone().add(new THREE.Vector3(s(w) * largo * 1.1, s(a) * largo, -c(a) * largo));
      const seg = <group key={i}><Tubo a={punta} b={b} R={(gato ? 0.026 : 0.034) - i * 0.002} r={(gato ? 0.026 : 0.036) - i * 0.002} color={i === N - 1 ? det : color} /><Bola en={b} r={(gato ? 0.025 : 0.033) - i * 0.002} color={i === N - 1 ? det : color} /></group>;
      punta = b; a += gato ? 0.16 : 0.24;
      return seg;
    });
    cuerpo = (
      <>
        <Bola en={[0, LOMO.y - H, LOMO.centro]} r={LOMO.medida} color={color} detalle={det2} />
        <Bola en={[0, 0.0, 0.17]} r={[0.17, 0.2, 0.18]} color={color} detalle={det2} />
        <Bola en={[0, -0.05, 0.225]} r={[0.12, 0.15, 0.14]} color={det} detalle={det2} />
        {cola}
        <Tubo a={new THREE.Vector3(0, 0.06, 0.2)} b={new THREE.Vector3(0, 0.27 - p.baja, 0.32)} r={0.125} R={0.105} color={color} lados={10} />
        {props.collar ? <mesh position={[0, 0.17 - p.baja * 0.5, 0.265]} rotation={[Math.PI / 2 + 0.5, 0, 0]}><torusGeometry args={[0.128, 0.022, 8, 22]} /><meshLambertMaterial color={props.collar} /></mesh> : null}
        <group position={[0, 0.27 - p.baja, 0.32]} rotation={[cabeza[0] - p.cabeceo * 0.35, cabeza[1], cabeza[2], "YXZ"]}>
          <Bola en={[0, 0.08, 0.03]} r={[0.17, 0.155, 0.155]} color={color} detalle={det2} />
          <group position={[0, 0.002, 0.08]} rotation={[g.boca * 0.5, 0, 0]}>
            <Bola en={[0, -0.018, 0.09]} r={[0.062, 0.026, 0.09]} color={oscurecer(det, 0.92)} detalle={det2} />
            {g.boca > 0.15 ? <Bola en={[0, 0.006, 0.1]} r={[0.04, 0.012, 0.075]} color="#e0626e" /> : null}
          </group>
          <Bola en={[0, 0.035, gato ? 0.135 : 0.17]} r={[gato ? 0.07 : 0.082, 0.052, gato ? 0.065 : 0.1]} color={det} detalle={det2} />
          <Bola en={[0, 0.068, gato ? 0.19 : 0.262]} r={gato ? [0.02, 0.014, 0.014] : [0.034, 0.026, 0.024]} color={gato ? "#e58a94" : "#231a20"} />
          {[-1, 1].map((l) => <Ojo key={l} en={[l * 0.07, 0.118, 0.13]} r={0.054} g={g} mira={mira} cierra={cierra} piel={oscurecer(color, 0.92)} afuera={l * 0.16} />)}
          {cejas([0.07, 0.185, 0.155], 0.07)}
          {[-1, 1].map((l) => gato
            ? <mesh key={l} position={[l * 0.105, 0.225, 0.01]} rotation={[0, 0, -l * 0.25]} castShadow><coneGeometry args={[0.062, 0.13, 4]} /><meshLambertMaterial color={color} flatShading /></mesh>
            : <group key={l} position={[l * 0.135, 0.17, 0.0]} rotation={[0.1, 0, l * (0.42 + 0.12 * p.sube * 10 + 0.05 * s(t * 2 * lento + l))]}><Bola en={[0, -0.09, 0]} r={[0.036, 0.125, 0.07]} color={oscurecer(color, 0.66)} detalle={det2} /></group>)}
        </group>
      </>
    );
  } else if (fam === "ave") {
    const pato = tipo === "pato";
    miembros = patas(0.02, 0.14, -1, [[0.08, -0.1, 0], [-0.08, -0.1, 0]], pato ? det : "#e8a13a", (_, f) => <mesh position={f.clone().add(new THREE.Vector3(0, -0.006, 0.045))} scale={[1, 0.22, 1.3]} castShadow><coneGeometry args={[0.062, 0.05, 3]} /><meshLambertMaterial color={pato ? det : "#e8a13a"} flatShading /></mesh>);
    cuerpo = (
      <>
        <Bola en={[0, 0.02, -0.02]} r={[0.185, 0.175, 0.25]} color={color} detalle={2} />
        <mesh position={[0, 0.12, -0.25]} rotation={[-0.95 + p.cola * 0.1, 0, 0]} castShadow><coneGeometry args={[0.1, 0.2, 6]} /><meshLambertMaterial color={color} flatShading /></mesh>
        {[-1, 1].map((l) => <group key={l} position={[l * 0.165, 0.09, 0.03]} rotation={[0, 0, l * p.alas * 1.7]}><Bola en={[l * 0.015, -0.065, -0.05]} r={[0.036, 0.1, 0.17]} color={oscurecer(color, 0.93)} /></group>)}
        <Tubo a={new THREE.Vector3(0, 0.1, 0.11)} b={new THREE.Vector3(0, 0.4 - p.baja, 0.15)} r={0.095} R={0.07} color={color} lados={9} />
        <group position={[0, 0.41 - p.baja, 0.15]} rotation={[cabeza[0] - p.cabeceo * 0.4, cabeza[1], cabeza[2], "YXZ"]}>
          <Bola en={[0, 0.06, 0.01]} r={[0.125, 0.125, 0.12]} color={color} detalle={2} />
          <Bola en={[0, 0.035, 0.155]} r={pato ? [0.075, 0.026, 0.095] : [0.04, 0.03, 0.07]} color={det} detalle={2} />
          <group position={[0, 0.02, 0.09]} rotation={[0.12 + g.boca * 0.6, 0, 0]}><Bola en={[0, -0.008, 0.05]} r={pato ? [0.062, 0.017, 0.08] : [0.03, 0.016, 0.055]} color={oscurecer(det, 0.8)} detalle={2} /></group>
          {[-1, 1].map((l) => <Ojo key={l} en={[l * 0.066, 0.1, 0.08]} r={0.052} g={g} mira={mira} cierra={cierra} piel={oscurecer(color, 0.9)} afuera={l * 0.35} />)}
          {cejas([0.072, 0.165, 0.11], 0.06)}
          {pato ? [-0.4, 0, 0.4].map((a) => <mesh key={a} position={[a * 0.06, 0.21, -0.01]} rotation={[-0.25, 0, -a]} castShadow><coneGeometry args={[0.018, 0.085, 5]} /><meshLambertMaterial color={color} flatShading /></mesh>)
            : <>{[0, 1, 2].map((i) => <Bola key={i} en={[0, 0.2 - Math.abs(i - 1) * 0.02, 0.07 - i * 0.06]} r={[0.02, 0.045, 0.036]} color="#d8323c" />)}<Bola en={[0, -0.045, 0.12]} r={[0.022, 0.042, 0.02]} color="#d8323c" /></>}
        </group>
      </>
    );
  } else if (fam === "rana") {
    miembros = p.pies.map((m, i) => { const l = i % 2 ? -1 : 1, atras = i > 1, a = V([l * (atras ? 0.2 : 0.16), -0.14, atras ? -0.1 : 0.14]), f = new THREE.Vector3(m[0], m[1] + 0.03, m[2]); const o = doblar(a, f, 0.2, 0.2, new THREE.Vector3(l, atras ? 0.9 : 0.2, atras ? -0.2 : 0)); return <group key={i}><Tubo a={a} b={o.medio} r={0.05} R={atras ? 0.085 : 0.05} color={color} /><Bola en={o.medio} r={0.052} color={color} /><Tubo a={o.medio} b={o.fin} r={0.036} R={0.045} color={color} /><Bola en={o.fin.clone().add(new THREE.Vector3(0, -0.012, 0.04))} r={[0.07, 0.02, 0.09]} color={oscurecer(color, 0.85)} /></group>; });
    cuerpo = (
      <group rotation={[cabeza[0] * 0.5, cabeza[1] * 0.6, cabeza[2]]}>
        <Bola en={[0, 0.02, -0.02]} r={[0.3, 0.25, 0.28]} color={color} detalle={2} />
        <Bola en={[0, -0.075, 0.07]} r={[0.25, 0.17, 0.22]} color={det} detalle={2} />
        <Bola en={[0, 0.13, 0.08]} r={[0.27, 0.16, 0.21]} color={color} detalle={2} />
        <mesh position={[0, 0.055, 0.115]} scale={[1, 0.12 + g.boca * 0.9, 1]} rotation={[0.1, 0, 0]}><sphereGeometry args={[0.205, 20, 10]} /><meshBasicMaterial color="#5a1a28" /></mesh>
        {[-1, 1].map((l) => <group key={l}><Bola en={[l * 0.145, 0.27, 0.09]} r={0.092} color={color} detalle={2} /><Ojo en={[l * 0.15, 0.29, 0.135]} r={0.075} g={g} mira={mira} cierra={cierra} piel={oscurecer(color, 0.9)} afuera={l * 0.2} /></group>)}
        {cejas([0.15, 0.4, 0.15], 0.1)}
      </group>
    );
  } else {
    miembros = p.pies.map((m, i) => { const l = i % 2 ? -1 : 1, z0 = i > 1 ? -0.12 : 0.12, a = V([l * 0.2, -0.18, z0]), b = new THREE.Vector3(m[0], m[1] + 0.005, m[2]), d = a.clone().sub(b); return <mesh key={i} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())} castShadow><boxGeometry args={[0.1, d.length(), 0.1]} /><meshLambertMaterial color={oscurecer(color, 0.8)} flatShading /></mesh>; });
    cuerpo = (
      <group rotation={[cabeza[0] * 0.5, cabeza[1] * 0.8, cabeza[2]]}>
        <mesh castShadow receiveShadow><boxGeometry args={[0.66, 0.5, 0.46]} /><meshLambertMaterial color={color} flatShading /></mesh>
        {[-1, 1].map((l) => <mesh key={l} position={[l * 0.385, 0.02, 0]} rotation={[0, 0, l * p.alas * 1.4]} castShadow><boxGeometry args={[0.12, 0.13, 0.16]} /><meshLambertMaterial color={oscurecer(color, 0.88)} flatShading /></mesh>)}
        {[-1, 1].map((l) => <mesh key={l} position={[l * 0.14 + mira[0] * 0.03, 0.07 + mira[1] * 0.03, 0.235]} scale={[1, Math.max(0.08, 1 - Math.max(0, cierra - 0.1) * 1.1) * g.ojo, 1]} rotation={[0, 0, -l * g.ceja * 0.5]}><boxGeometry args={[0.06, 0.13, 0.02]} /><meshBasicMaterial color={det} /></mesh>)}
        {g.boca > 0.03 ? <mesh position={[0, -0.09, 0.235]}><boxGeometry args={[0.14, 0.02 + g.boca * 0.1, 0.02]} /><meshBasicMaterial color={det} /></mesh> : null}
      </group>
    );
  }
  return (
    <group position={[x, y, z]} rotation={[0, giro * D, 0]}>
      <group scale={alto}>{miembros}<group position={centro} quaternion={q}>{cuerpo}</group></group>
      {/* lo montado se escribe en metros, con el lomo a la altura de un animal de pie */}
      {props.children ? <group position={centro.clone().multiplyScalar(alto)} quaternion={q}><group position={[0, -H * alto, 0]}>{props.children}</group></group> : null}
    </group>
  );
};
