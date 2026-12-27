import { Lottie, type LottieAnimationData } from "@remotion/lottie";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame, useDelayRender } from "remotion";
import { propias } from "./propias";
import type { Escena, Plan } from "./tipos";

type P = { e: Escena; plan: Plan; n: number };
const suave = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) } as const;

// Página HTML que define window.dibujar(t, dur): se pinta en cada cuadro.
const Pagina = ({ e, plan }: P) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLIFrameElement>(null);
  const [lista, setLista] = useState(false);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [espera] = useState(() => delayRender(`Cargando ${e.animacion}`));
  const dibujar = useCallback(() => {
    const w = ref.current?.contentWindow as (Window & { dibujar?: (t: number, d: number, golpes: number[]) => void }) | null | undefined;
    if (!w?.dibujar) throw new Error(`${e.animacion} no define window.dibujar(t, dur)`);
    w.dibujar(frame / plan.fps, e.frames / plan.fps, e.golpes);
  }, [frame, e, plan.fps]);
  useLayoutEffect(() => {
    if (lista) dibujar();
  }, [lista, dibujar]);
  const cargar = async () => {
    try {
      await ref.current?.contentDocument?.fonts.ready;
      dibujar();
      setLista(true);
      continueRender(espera);
    } catch (err) {
      cancelRender(err);
    }
  };
  const [archivo, hash] = (e.animacion as string).split("#");
  return (
    <iframe
      ref={ref}
      title="escena"
      src={staticFile(archivo) + (hash ? `#${hash}` : "")}
      onLoad={cargar}
      style={{ width: plan.W, height: plan.H, border: 0 }}
    />
  );
};

const Imagen = ({ e, plan }: P) => {
  const f = useCurrentFrame();
  const { W, H } = plan;
  const contener = e.encuadre === "contener";
  const iw = e.ancho as number;
  const ih = e.alto as number;
  // Contenida deja libre la franja de arriba, donde va el rótulo.
  const k = contener ? Math.min((W * 0.9) / iw, (H * 0.76) / ih) : Math.max(W / iw, H / ih);
  const w = iw * k;
  const h = ih * k;
  const x = (W - w) / 2;
  const y = contener ? H * 0.57 - h / 2 : (H - h) / 2;
  const r = e.resaltar;
  const g = 10;
  const caja = r && { left: x + r[0] * w - g, top: y + r[1] * h - g, width: r[2] * w + 2 * g, height: r[3] * h + 2 * g };
  const foco = caja ? [caja.left + caja.width / 2, caja.top + caja.height / 2] : [W / 2, H / 2];
  const z = contener ? 0.05 : 0.14;
  const avance = [0, e.frames];
  const zoom = {
    acercar: r
      ? // Primero se ve la pantalla completa y luego la cámara va al botón.
        interpolate(f, [10, 40], [1, 1 + z], suave)
      : interpolate(f, avance, [1, 1 + z]),
    alejar: interpolate(f, avance, [1 + z, 1]),
    izquierda: 1 + z,
    derecha: 1 + z,
    fijo: 1,
  }[e.movimiento];
  const lado = { izquierda: -1, derecha: 1 }[e.movimiento as string] ?? 0;
  const mover = lado * interpolate(f, avance, [(z * W) / 2, (-z * W) / 2]);
  const aparece = interpolate(f, [12, 26], [0, 1], suave);
  const pulso = interpolate(f, [26, 34, 44], [1, 1.06, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transformOrigin: `${foco[0]}px ${foco[1]}px`, scale: String(zoom), translate: `${mover}px 0` }}>
        <Img
          src={staticFile(e.imagen as string)}
          style={{
            position: "absolute", left: x, top: y, width: w, height: h,
            borderRadius: contener ? 14 : 0, boxShadow: contener ? "0 24px 70px rgba(0,0,0,.45)" : undefined,
          }}
        />
        {caja ? (
          <div
            style={{
              position: "absolute", ...caja, borderRadius: 14, opacity: aparece, scale: String(pulso),
              border: `7px solid ${plan.acento}`, boxShadow: `0 0 0 4000px rgba(10,14,22,.42)`, boxSizing: "border-box",
            }}
          />
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Tarjeta = ({ e, plan }: P) => {
  const f = useCurrentFrame();
  const t = e.tarjeta as NonNullable<Escena["tarjeta"]>;
  const u = Math.min(plan.W, plan.H) / 1080;
  const entra = (i: number) => ({
    opacity: interpolate(f, [6 + i * 7, 22 + i * 7], [0, 1], suave),
    translate: `0 ${interpolate(f, [6 + i * 7, 22 + i * 7], [34 * u, 0], suave)}px`,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 10%", color: "white" }}>
      <div style={{ width: interpolate(f, [0, 18], [0, 120 * u], suave), height: 12 * u, backgroundColor: plan.acento, marginBottom: 38 * u }} />
      <div style={{ fontSize: 92 * u, lineHeight: 1.12, letterSpacing: "-0.02em", ...entra(0) }}>{t.titulo}</div>
      {t.subtitulo ? (
        <div style={{ fontSize: 44 * u, fontWeight: 500, color: "#C3C9D6", marginTop: 24 * u, ...entra(1) }}>{t.subtitulo}</div>
      ) : null}
      {(t.puntos ?? []).map((p, i) => (
        <div key={p} style={{ fontSize: 46 * u, fontWeight: 500, lineHeight: 1.3, marginTop: 26 * u, ...entra(i + 2) }}>{p}</div>
      ))}
    </AbsoluteFill>
  );
};

const Comando = ({ e, plan }: P) => {
  const f = useCurrentFrame();
  const { lineas } = e.comando as NonNullable<Escena["comando"]>;
  const u = Math.min(plan.W, plan.H) / 1080;
  const largo = Math.max(...lineas.map((l) => l.length));
  const px = Math.max(20, Math.min(46, (plan.W * 0.86 - 100 * u) / (largo * 0.6) / u)) * u;
  // Lo que empieza con $ se escribe letra por letra; las respuestas aparecen completas.
  const total = lineas.reduce((s, l) => s + (l.startsWith("$") ? l.length + 6 : 4), 0);
  const vel = Math.max(1, total / (e.frames * 0.55));
  let desde = 0;
  const vistas = lineas.map((l) => {
    const orden = l.startsWith("$");
    const visto = (f - 12) * vel - desde;
    desde += orden ? l.length + 6 : 4;
    return { orden, visto, t: orden ? l.slice(0, Math.max(0, Math.floor(visto))) : visto > 0 ? l : "", completa: visto >= l.length };
  });
  const activa = vistas.findIndex((v) => v.orden && !v.completa);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 7%", top: "5%" }}>
      <div style={{ backgroundColor: "#0B0E14", border: `${3 * u}px solid #3A4358`, borderRadius: 20 * u, padding: `${28 * u}px ${50 * u}px ${46 * u}px`, boxShadow: "0 24px 70px rgba(0,0,0,.45)" }}>
        <div style={{ display: "flex", gap: 16 * u, marginBottom: 30 * u }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => (
            <div key={c} style={{ width: 24 * u, height: 24 * u, borderRadius: "50%", backgroundColor: c }} />
          ))}
        </div>
        {vistas.map((v, i) => (
          <div key={i} style={{ fontFamily: "JetBrains Mono, monospace", fontWeight: 400, fontSize: px, height: px * 1.6, whiteSpace: "pre", color: v.orden ? "white" : "#93A0B8" }}>
            {v.t}
            {i === (activa < 0 ? lineas.length : activa) && f % 20 < 12 ? <span style={{ color: plan.acento }}>▌</span> : null}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Storyboard = ({ e, plan, n }: P) => (
  <AbsoluteFill style={{ alignItems: "center", top: "32%", padding: "0 13%", textAlign: "center", color: "#C9CDD8", fontSize: 38, fontWeight: 500 }}>
    <div style={{ color: plan.acento, fontSize: 40, fontWeight: 800, marginBottom: 20 }}>ESCENA {n}</div>
    {e.visual}
  </AbsoluteFill>
);

// Archivo de LottieFiles. Si dura menos que la escena, se repite.
const DibujoLottie = ({ e, plan }: P) => {
  const [datos, setDatos] = useState<LottieAnimationData | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [espera] = useState(() => delayRender(`Cargando ${e.lottie}`));
  useEffect(() => {
    fetch(staticFile(e.lottie as string))
      .then((r) => r.json())
      .then((d) => {
        setDatos(d);
        continueRender(espera);
      })
      .catch(cancelRender);
  }, [e.lottie, espera, continueRender, cancelRender]);
  if (!datos) return null;
  const contener = e.encuadre === "contener";
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Lottie
        loop
        animationData={datos}
        style={contener ? { width: "80%", height: "52%" } : { width: plan.W, height: plan.H }}
        preserveAspectRatio={contener ? "xMidYMid meet" : "xMidYMid slice"}
      />
    </AbsoluteFill>
  );
};

export const Visual = (p: P) => {
  const { e, plan } = p;
  if (e.animacion) return <Pagina {...p} />;
  if (e.remotion) {
    const C = propias[e.remotion];
    if (!C) throw new Error(`No existe el componente ${e.remotion}`);
    return <C dur={e.frames / plan.fps} golpes={e.golpes} />;
  }
  if (e.lottie) return <DibujoLottie {...p} />;
  if (e.clip)
    return (
      <OffthreadVideo muted src={staticFile(e.clip)} startFrom={Math.round(e.recorte * plan.fps)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    );
  if (e.imagen) return <Imagen {...p} />;
  if (e.tarjeta) return <Tarjeta {...p} />;
  if (e.comando) return <Comando {...p} />;
  return <Storyboard {...p} />;
};
