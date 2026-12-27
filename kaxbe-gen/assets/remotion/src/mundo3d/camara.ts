// Cámara por tomas. Todo sale de t, así cualquier cuadro se puede dibujar suelto y sale igual.
export type V3 = [number, number, number];
export type Toma = {
  /** segundo en que la cámara YA llegó a este encuadre */
  t: number;
  en: V3;
  mira: V3;
  /** ángulo del lente: 25 acerca y aplana, 60 abre */
  lente?: number;
  /** inclinación en grados */
  giro?: number;
  /** salta aquí en vez de viajar */
  corte?: boolean;
  /** cuánto dura el viaje hasta esta toma (s). Sin él, usa todo el tiempo desde la anterior, hasta 1.4 s */
  viaje?: number;
  /** punto nítido; sin él, lo que mira la cámara */
  foco?: V3;
  /** desenfoque del fondo: 0 nada, 8 suave, 14 primer plano */
  desenfoque?: number;
  /** cuánto se acerca por segundo mientras espera. 0.03 normal, 0 quieta */
  empuje?: number;
};
type Vista = { en: V3; mira: V3; foco: V3; lente: number; giro: number; desenfoque: number };

const cl = (x: number) => Math.min(1, Math.max(0, x));
const viajeSuave = (u: number) => { const x = cl(u); return x * x * x * (x * (6 * x - 15) + 10); };
const L = (a: number, b: number, k: number) => a + (b - a) * k;
const L3 = (a: V3, b: V3, k: number): V3 => [L(a[0], b[0], k), L(a[1], b[1], k), L(a[2], b[2], k)];

const quieta = (k: Toma, t: number): Vista => {
  const mira = k.mira, avance = 1 - Math.exp(-(k.empuje ?? 0.03) * Math.max(0, t - k.t));
  return { en: L3(k.en, mira, avance), mira, foco: k.foco ?? mira, lente: k.lente ?? 40, giro: k.giro ?? 0, desenfoque: k.desenfoque ?? 0 };
};

export const vistaEn = (tomas: Toma[], t: number): Vista => {
  let i = 0;
  while (i + 1 < tomas.length && tomas[i + 1].t <= t) i++;
  const a = quieta(tomas[i], t), sig = tomas[i + 1];
  if (!sig || sig.corte) return a;
  const dur = Math.min(sig.viaje ?? 1.4, sig.t - tomas[i].t);
  const k = viajeSuave((t - (sig.t - dur)) / dur);
  if (k <= 0) return a;
  const b = quieta(sig, sig.t);
  return {
    en: L3(a.en, b.en, k), mira: L3(a.mira, b.mira, k), foco: L3(a.foco, b.foco, k),
    lente: L(a.lente, b.lente, k), giro: L(a.giro, b.giro, k), desenfoque: L(a.desenfoque, b.desenfoque, k),
  };
};

/** Sacudida de un golpe: cambia de lado en cada cuadro y se apaga en 7. Devuelve cuánto mover la vista. */
export const sacudida = (golpes: number[], t: number, fps: number) => {
  let s = 0;
  for (const g of golpes) {
    const n = Math.round((t - g) * fps);
    if (n >= 0 && n < 7) s += (n % 2 ? -1 : 1) * (1 - n / 7);
  }
  return s;
};

export const revisarTomas = (tomas: Toma[]) => {
  if (!tomas.length) throw new Error("mundo3d: camara necesita al menos una toma");
  tomas.forEach((k, i) => {
    if (i && k.t <= tomas[i - 1].t) throw new Error(`mundo3d: las tomas van en orden de tiempo; revisa la toma ${i + 1} (t=${k.t})`);
  });
};
