// Utilería de pocas caras para escenas con muñecos: un cuarto, sus muebles y un parque.
import { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "./camara";
import { Lampara, useT } from "./index";
import { azar, bulto } from "./piezas";

const Caja = ({ en, m, color, giro = [0, 0, 0] }: { en: V3; m: V3; color: string; giro?: V3 }) => (
  <mesh position={en} rotation={giro} castShadow receiveShadow><boxGeometry args={m} /><meshLambertMaterial color={color} flatShading /></mesh>
);
const Luz = ({ en, r, color }: { en: V3; r: number; color: V3 }) => <mesh position={en}><sphereGeometry args={[r, 14, 10]} /><meshBasicMaterial color={color} /></mesh>;

/** Cuarto de tres paredes, abierto hacia la cámara. `en` es el centro del piso. */
export const Cuarto = ({ en = [0, 0, 0], medida = [6, 5, 3], pared = "#8a6bb0", piso = "#a5714d", zocalo = "#f0e6d8", ventana = true }: { en?: V3; medida?: V3; pared?: string; piso?: string; zocalo?: string; ventana?: boolean }) => {
  const [w, f, h] = medida, vx = -w * 0.27;
  return (
    <group position={en}>
      {Array.from({ length: Math.ceil(w / 0.42) }, (_, i) => <Caja key={i} en={[-w / 2 + 0.21 + i * 0.42, -0.05, 0]} m={[0.41, 0.1, f]} color={`#${new THREE.Color(piso).multiplyScalar(0.9 + azar(i) * 0.2).getHexString()}`} />)}
      <Caja en={[0, -0.09, 0]} m={[w, 0.1, f]} color="#5a3a2a" />
      <Caja en={[0, h / 2, -f / 2 - 0.05]} m={[w, h, 0.1]} color={pared} />
      <Caja en={[-w / 2 - 0.05, h / 2, 0]} m={[0.1, h, f]} color={pared} /><Caja en={[w / 2 + 0.05, h / 2, 0]} m={[0.1, h, f]} color={pared} />
      <Caja en={[0, 0.08, -f / 2 + 0.02]} m={[w, 0.16, 0.05]} color={zocalo} />
      {ventana ? (
        <group position={[vx, h * 0.58, -f / 2 + 0.02]}>
          <mesh><planeGeometry args={[1.1, 1.2]} /><meshBasicMaterial color="#2b3a7a" /></mesh>
          {[0, 1, 2, 3, 4].map((i) => <Luz key={i} en={[azar(i) - 0.5, azar(i + 9) - 0.45, 0.01]} r={0.012} color={[1.2, 1.2, 1.1]} />)}
          <Luz en={[0.27, 0.3, -0.06]} r={0.13} color={[1.05, 1, 0.8]} />
          {[-0.57, 0, 0.57].map((x) => <Caja key={x} en={[x, 0, 0.03]} m={[0.07, 1.3, 0.07]} color={zocalo} />)}
          {[-0.62, 0, 0.62].map((y) => <Caja key={y} en={[0, y, 0.03]} m={[1.2, 0.07, 0.07]} color={zocalo} />)}
        </group>
      ) : null}
    </group>
  );
};

/** Cama con cabecera acolchada pegada al fondo. El colchón queda a 0.55 m. `cobija` 0 a 1: cuánto tapa. */
export const Cama = ({ en, giro = 0, ancho = 1.7, color = "#d9577a", cobija = 0.6, cabecera = "#5b4a8a" }: { en: V3; giro?: number; ancho?: number; color?: string; cobija?: number; cabecera?: string }) => {
  const largo = 2.1, cojin = useMemo(() => { const g = bulto(3, 0.06, false); return g; }, []);
  const manta = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 12, 14).toNonIndexed(), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), borde = Math.max(0, Math.abs(x) - 0.44) / 0.06;
      p.setZ(i, 0.05 * Math.sin(x * 13 + y * 5) * Math.sin(y * 11) - borde * 0.4 + 0.29 * Math.exp(-(x * x) / 0.03) * (y > -0.45 ? 1 : 0.2));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const l = (largo - 0.1) * cobija;
  return (
    <group position={en} rotation={[0, (giro * Math.PI) / 180, 0]}>
      <Caja en={[0, 0.2, 0]} m={[ancho + 0.1, 0.24, largo + 0.08]} color="#7a4d35" />
      <Caja en={[0, 0.43, 0]} m={[ancho, 0.24, largo]} color="#f3ece2" />
      {[0, 1, 2, 3].map((i) => [0, 1].map((j) => (
        <mesh key={`${i}${j}`} position={[(-1.5 + i) * (ancho / 4 + 0.02), 0.62 + j * 0.42, -largo / 2 - 0.05]} castShadow receiveShadow><boxGeometry args={[ancho / 4, 0.4, 0.14, 1, 1, 1]} /><meshLambertMaterial color={cabecera} flatShading /></mesh>
      )))}
      {[-1, 1].map((s) => <mesh key={s} geometry={cojin} position={[s * ancho * 0.24, 0.62, -largo / 2 + 0.3]} scale={[0.35, 0.12, 0.23]} rotation={[0.25, 0, s * 0.05]} castShadow receiveShadow><meshLambertMaterial color="#fff6ea" /></mesh>)}
      {cobija > 0.05 ? <mesh geometry={manta} position={[0, 0.6, largo / 2 - l / 2 + 0.02]} rotation={[-Math.PI / 2, 0, 0]} scale={[ancho + 0.14, l, 1]} castShadow receiveShadow><meshLambertMaterial color={color} flatShading side={THREE.DoubleSide} /></mesh> : null}
    </group>
  );
};

/** Mesa de noche con lámpara encendida. */
export const Buro = ({ en, color = "#7a4d35", luz = "#ffc27a", encendida = 1 }: { en: V3; color?: string; luz?: string; encendida?: number }) => (
  <group position={en}>
    <Caja en={[0, 0.27, 0]} m={[0.46, 0.5, 0.4]} color={color} /><Caja en={[0, 0.34, 0.205]} m={[0.36, 0.15, 0.02]} color="#9a6a4a" />
    <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.03, 0.08, 0.2, 8]} /><meshLambertMaterial color="#f2c14e" flatShading /></mesh>
    <mesh position={[0, 0.83, 0]}><cylinderGeometry args={[0.1, 0.17, 0.24, 9]} /><meshBasicMaterial color={encendida ? [1.5, 1.15, 0.72] : "#8a7a6a"} /></mesh>
    {encendida ? <Lampara en={[0, 0.95, 0.3]} color={luz} fuerza={2.2 * encendida} alcance={4.5} /> : null}
  </group>
);

/** Serie de foquitos colgada entre dos puntos. */
export const Foquitos = ({ de, a, cuantos = 11, cae = 0.35 }: { de: V3; a: V3; cuantos?: number; cae?: number }) => {
  const t = useT(), col: V3[] = [[1.8, 1.25, 0.6], [1.7, 0.7, 0.8], [0.7, 1.3, 1.7]];
  return <>{Array.from({ length: cuantos }, (_, i) => {
    const k = i / (cuantos - 1), b = 0.85 + 0.15 * Math.sin(t * 3 + i * 2.1), q = col[i % 3];
    return <Luz key={i} en={[de[0] + (a[0] - de[0]) * k, de[1] + (a[1] - de[1]) * k - cae * 4 * k * (1 - k), de[2] + (a[2] - de[2]) * k]} r={0.032} color={[q[0] * b, q[1] * b, q[2] * b]} />;
  })}</>;
};

export const Banca = ({ en, giro = 0, color = "#a8683f" }: { en: V3; giro?: number; color?: string }) => (
  <group position={en} rotation={[0, (giro * Math.PI) / 180, 0]}>
    {[-0.14, 0, 0.14].map((z) => <Caja key={z} en={[0, 0.45, z]} m={[1.7, 0.05, 0.12]} color={color} />)}
    {[0.66, 0.84].map((y) => <Caja key={y} en={[0, y, -0.25 - (y - 0.66) * 0.2]} m={[1.7, 0.13, 0.04]} color={color} giro={[-0.18, 0, 0]} />)}
    {[-0.72, 0.72].map((x) => <group key={x}><Caja en={[x, 0.22, 0.12]} m={[0.06, 0.44, 0.06]} color="#2c2f45" /><Caja en={[x, 0.45, -0.24]} m={[0.06, 0.92, 0.06]} color="#2c2f45" /></group>)}
  </group>
);

export const Farol = ({ en, alto = 3, luz = "#ffcf8a", fuerza = 9 }: { en: V3; alto?: number; luz?: string; fuerza?: number }) => (
  <group position={en}>
    <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.09, 0.15, 0.24, 8]} /><meshLambertMaterial color="#2c2f45" flatShading /></mesh>
    <mesh position={[0, alto / 2, 0]} castShadow><cylinderGeometry args={[0.035, 0.05, alto, 7]} /><meshLambertMaterial color="#2c2f45" flatShading /></mesh>
    <Luz en={[0, alto + 0.12, 0]} r={0.17} color={[2, 1.5, 0.85]} />
    <mesh position={[0, alto + 0.31, 0]}><coneGeometry args={[0.22, 0.16, 8]} /><meshLambertMaterial color="#2c2f45" flatShading /></mesh>
    <Lampara en={[0, alto, 0.35]} color={luz} fuerza={fuerza} alcance={8} />
  </group>
);

/** Árbol de pocas caras: copa redonda, o pino con `pino`. */
export const ArbolFacetas = ({ en, alto = 3.6, color = "#3f9d6b", tronco = "#6d4632", semilla = 1, pino = false }: { en: V3; alto?: number; color?: string; tronco?: string; semilla?: number; pino?: boolean }) => {
  const t = useT(), copas = useMemo(() => [0, 1, 2].map((i) => bulto(semilla * 3 + i, 0.2, true)), [semilla]);
  return (
    <group position={en} scale={alto} rotation={[0, semilla * 1.7, Math.sin(t * 0.9 + semilla) * 0.012]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow><cylinderGeometry args={[0.028, 0.05, 0.42, 6]} /><meshLambertMaterial color={tronco} flatShading /></mesh>
      {pino ? [0, 1, 2].map((i) => <mesh key={i} position={[0, 0.42 + i * 0.2, 0]} castShadow receiveShadow><coneGeometry args={[0.25 - i * 0.06, 0.32, 7]} /><meshLambertMaterial color={color} flatShading /></mesh>)
        : copas.map((g, i) => <mesh key={i} geometry={g} position={[(azar(semilla + i) - 0.5) * 0.2, 0.55 + i * 0.13, (azar(semilla + i + 4) - 0.5) * 0.2]} scale={0.25 - i * 0.045} castShadow receiveShadow><meshLambertMaterial color={color} flatShading /></mesh>)}
    </group>
  );
};

/** Edificios lejanos con ventanas encendidas, en fila de lado a lado. */
export const Ciudad = ({ en = [0, 0, -26], ancho = 50, color = "#3a3f8c", luz = [1.15, 0.9, 0.5] }: { en?: V3; ancho?: number; color?: string; luz?: V3 }) => {
  const N = Math.round(ancho / 2.6);
  const vent = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(...luz) }), N * 40), o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < N; i++) {
      const h = 4 + azar(i + 3) * 8;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 10; b++) if (b * 0.85 + 1 < h - 0.5 && azar(i * 50 + a * 11 + b) > 0.55) {
        o.position.set(-ancho / 2 + i * 2.6 - 0.75 + a * 0.5, b * 0.85 + 1, 1.12 + (azar(i) - 0.5) * 3); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
      }
    }
    m.count = k; m.frustumCulled = false;
    return m;
  }, [N, ancho, luz[0], luz[1], luz[2]]);
  return (
    <group position={en}>
      {Array.from({ length: N }, (_, i) => { const h = 4 + azar(i + 3) * 8; return <Caja key={i} en={[-ancho / 2 + i * 2.6, h / 2, (azar(i) - 0.5) * 3]} m={[2.2, h, 2.2]} color={color} />; })}
      <primitive object={vent} />
    </group>
  );
};

export const Puerta = ({ en, giro = 0, abre = 0, color = "#c9573f", marco = "#f0e6d8" }: { en: V3; giro?: number; abre?: number; color?: string; marco?: string }) => (
  <group position={en} rotation={[0, (giro * Math.PI) / 180, 0]}>
    <Caja en={[-0.5, 1.05, 0]} m={[0.1, 2.1, 0.16]} color={marco} /><Caja en={[0.5, 1.05, 0]} m={[0.1, 2.1, 0.16]} color={marco} /><Caja en={[0, 2.14, 0]} m={[1.1, 0.12, 0.16]} color={marco} />
    <group position={[-0.45, 0, 0]} rotation={[0, -abre * 1.7, 0]}>
      <Caja en={[0.45, 1.03, 0]} m={[0.9, 2.06, 0.06]} color={color} />
      {[0.6, 1.5].map((y) => <Caja key={y} en={[0.45, y, 0.035]} m={[0.6, 0.62, 0.02]} color={`#${new THREE.Color(color).multiplyScalar(0.8).getHexString()}`} />)}
      <mesh position={[0.8, 1, 0.07]}><icosahedronGeometry args={[0.04, 1]} /><meshLambertMaterial color="#f2c14e" flatShading /></mesh>
    </group>
  </group>
);
