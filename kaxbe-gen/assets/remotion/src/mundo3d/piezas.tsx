// Piezas de escenario listas. Son mallas normales: se pueden mezclar con las tuyas de three.js.
import { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { V3 } from "./camara";
import { useAmbiente, useT } from "./index";
import { enPantalla } from "./luz";
import { cloudHD, cobbleHD, ctex, facadeHD, grassHD, planksHD, rep, roofHD, stoneHD } from "./pintura";
import { NOINK } from "./tinta";

/** azar fijo: el mismo número siempre da lo mismo */
export const azar = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** Bulto orgánico: esfera deformada con ondas. Sirve de roca, arbusto o copa de árbol. */
export const bulto = (semilla: number, fuerza = 0.22, plano = false) => {
  const g = new THREE.IcosahedronGeometry(1, plano ? 1 : 12), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  const f = [1, 2, 3].map((k) => [azar(semilla * 7 + k) * 6, azar(semilla * 11 + k) * 6, 1.3 + k * 0.9]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let r = 1;
    for (const [a, b, w] of f) r += (fuerza / w) * Math.sin(v.x * w * 1.7 + a) * Math.cos(v.z * w * 1.5 + b + v.y * w);
    p.setXYZ(i, v.x * r, v.y * r, v.z * r);
  }
  if (plano) { g.computeVertexNormals(); return g; }
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  const s = mergeVertices(g, 1e-4);
  s.computeVertexNormals();
  return s;
};

const PISOS = {
  pasto: () => [grassHD(), 4] as const,
  adoquin: () => [cobbleHD(), 4] as const,
  piedra: () => [stoneHD(), 4] as const,
  madera: () => [planksHD(), 2] as const,
  tierra: () => [ctex("kaxbe-tierra", 1024, 1024, (g, r) => {
    g.fillStyle = "#a9825a"; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024, y = r() * 1024, a = 10 + r() * 60;
      g.fillStyle = r() > 0.5 ? "rgba(196,158,112,.22)" : "rgba(120,86,56,.2)";
      for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, a * 0.45, 0, 0, 7); g.fill(); }
    }
  }), 5] as const,
};
/** Piso plano. `medida` en metros; centro en `en`. */
export const Suelo = ({ tipo = "pasto", medida = [120, 120], en = [0, 0, 0], color }: { tipo?: keyof typeof PISOS; medida?: [number, number]; en?: V3; color?: string }) => {
  const map = useMemo(() => { const [t, m] = PISOS[tipo](); return rep(t, medida[0] / m, medida[1] / m); }, [tipo, medida[0], medida[1]]);
  return (
    <mesh position={en} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={medida} />
      <meshLambertMaterial map={map} color={color ?? "#ffffff"} />
    </mesh>
  );
};

export const Roca = ({ en, medida = [1, 0.7, 1], color = "#8d8f92", semilla = 1 }: { en: V3; medida?: V3; color?: string; semilla?: number }) => {
  const g = useMemo(() => bulto(semilla, 0.3, true), [semilla]);
  return <mesh geometry={g} position={en} scale={medida} rotation={[0, semilla, 0]} castShadow receiveShadow><meshLambertMaterial color={color} flatShading /></mesh>;
};

/** Árbol de copa redonda; las hojas se mecen poco a poco. */
export const Arbol = ({ en, alto = 5, color = "#5f9a3c", tronco = "#7a5238", semilla = 1 }: { en: V3; alto?: number; color?: string; tronco?: string; semilla?: number }) => {
  const t = useT();
  const copas = useMemo(() => [0, 1, 2, 3].map((i) => ({
    g: bulto(semilla * 5 + i, 0.2),
    p: [(azar(semilla + i * 3) - 0.5) * 0.42, 0.62 + i * 0.085, (azar(semilla + i * 5 + 1) - 0.5) * 0.42] as V3,
    k: 0.27 - i * 0.035,
  })), [semilla]);
  return (
    <group position={en} scale={alto} rotation={[0, semilla * 2.4, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow><cylinderGeometry args={[0.032, 0.055, 0.52, 10]} /><meshLambertMaterial color={tronco} /></mesh>
      <group rotation={[0, 0, Math.sin(t * 0.9 + semilla) * 0.012]}>
        {copas.map((c, i) => <mesh key={i} geometry={c.g} position={c.p} scale={[c.k, c.k * 0.82, c.k]} castShadow receiveShadow><meshLambertMaterial color={color} /></mesh>)}
      </group>
    </group>
  );
};

/** Casa con techo de dos aguas. El frente mira hacia +z (a la cámara). */
export const Casa = ({ en, ancho = 6, fondo = 6, alto = 3.2, pared = "#e8b45f", techo = "#b4533a", postigos = "#2f6f73", giro = 0 }: { en: V3; ancho?: number; fondo?: number; alto?: number; pared?: string; techo?: string; postigos?: string; giro?: number }) => {
  const m = useMemo(() => {
    const id = `${pared}${postigos}${alto}`;
    const frente = facadeHD(`k${id}${ancho}`, ancho, alto, { wall: pared, shutter: postigos, door: true });
    const lado = facadeHD(`l${id}${fondo}`, fondo, alto, { wall: pared, shutter: postigos });
    const cumbre = fondo * 0.34, t = new THREE.BufferGeometry();
    const h = fondo / 2, w = ancho / 2;
    t.setAttribute("position", new THREE.Float32BufferAttribute([w, 0, h, w, 0, -h, w, cumbre, 0, -w, 0, -h, -w, 0, h, -w, cumbre, 0], 3));
    t.computeVertexNormals();
    const largo = Math.hypot(h, cumbre) + 0.45;
    return { frente, lado, t, cumbre, largo, teja: rep(roofHD(techo), (ancho + 0.8) / 4, largo / 4), ang: Math.atan2(cumbre, h) };
  }, [ancho, fondo, alto, pared, techo, postigos]);
  return (
    <group position={en} rotation={[0, (giro * Math.PI) / 180, 0]}>
      <mesh position={[0, alto / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[ancho, alto, fondo]} />
        {[m.lado, m.lado, null, null, m.frente, m.lado].map((map, i) => <meshLambertMaterial key={i} attach={`material-${i}`} map={map} color={map ? "#ffffff" : pared} />)}
      </mesh>
      <mesh geometry={m.t} position={[0, alto, 0]} castShadow receiveShadow><meshLambertMaterial color={pared} /></mesh>
      {[1, -1].map((s) => (
        <group key={s} position={[0, alto + m.cumbre + 0.06, 0]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
          <group rotation={[m.ang, 0, 0]}>
            <mesh position={[0, 0, m.largo / 2]} castShadow receiveShadow>
              <boxGeometry args={[ancho + 0.8, 0.12, m.largo]} />
              <meshLambertMaterial map={m.teja} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

/** Superficie de agua con olas suaves y destellos. */
export const Agua = ({ en = [0, 0, 0], medida = [20, 20], cerca = "#22a7b6", lejos = "#1a5596", destello = "#ffffff" }: { en?: V3; medida?: [number, number]; cerca?: string; lejos?: string; destello?: string }) => {
  const t = useT();
  const { luz } = useAmbiente();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: enPantalla(cerca) }, b: { value: enPantalla(lejos) }, d: { value: enPantalla(destello) }, n: { value: enPantalla(luz.niebla) }, r: { value: new THREE.Vector2(luz.cerca, luz.lejos) } },
    vertexShader: "varying vec3 p; varying float z; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); p = w.xyz; vec4 v = viewMatrix * w; z = -v.z; gl_Position = projectionMatrix * v; }",
    fragmentShader: /* glsl */ `varying vec3 p; varying float z; uniform float t; uniform vec3 a, b, d, n; uniform vec2 r;
      void main(){
        float o = sin(p.x * 1.1 + t * 0.9 + sin(p.z * 0.7 + t * 0.4) * 1.6) + sin(p.z * 2.3 - t * 1.1 + sin(p.x * 0.9) * 1.3);
        vec3 k = mix(a, b, smoothstep(3.0, 30.0, z)) * (1.0 + 0.09 * floor(o * 1.5));
        float raya = smoothstep(1.72, 1.8, o) * (1.0 - smoothstep(12.0, 40.0, z));
        k = mix(k, d, raya * 0.55);
        gl_FragColor = vec4(mix(k, n, smoothstep(r.x, r.y, z)), 1.0);
      }`,
  }), [cerca, lejos, destello, luz]);
  mat.uniforms.t.value = t;
  return <mesh material={mat} position={en} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={medida} /></mesh>;
};

export const Nube = ({ en, ancho = 14, semilla = 1, viento = 0.15 }: { en: V3; ancho?: number; semilla?: number; viento?: number }) => {
  const t = useT();
  const { luz } = useAmbiente();
  const pal = useMemo(() => {
    const [h, , m] = luz.cielo.c.map((c) => new THREE.Color(c)), b = new THREE.Color(luz.carta[0], luz.carta[1], luz.carta[2]);
    const hex = (c: THREE.Color) => `#${c.getHexString()}`;
    return { lit: hex(h.clone().lerp(b, 0.82)), mid: hex(h.clone().lerp(b, 0.5)), shade: hex(m.clone().lerp(h, 0.65)) };
  }, [luz]);
  return (
    <sprite position={[en[0] + t * viento, en[1], en[2]]} scale={[ancho, ancho / 2, 1]} layers={NOINK}>
      <spriteMaterial map={cloudHD(semilla, pal)} depthWrite={false} fog={false} />
    </sprite>
  );
};
