import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Escena, Plan, Sub } from "./tipos";

type P = { e: Escena; plan: Plan };
const NEGRO = "#14161C";
const fijo = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Subtítulo: entra con un salto corto y se pinta la palabra que se está diciendo.
const Subtitulo = ({ sub, t, plan }: { sub: Sub; t: number; plan: Plan }) => {
  const vert = plan.H >= plan.W;
  const px = vert ? 80 : 58;
  const palabras = sub.texto.split(" ");
  const largo = palabras.reduce((s, p) => s + p.length + 1, 0);
  let ac = 0;
  const actual = palabras.findIndex((p) => {
    ac += p.length + 1;
    return (t - sub.a) / (sub.b - sub.a) < ac / largo;
  });
  const entra = interpolate(t - sub.a, [0, 0.1], [0.86, 1], { ...fijo, easing: Easing.out(Easing.back(2)) });
  return (
    <div style={{ position: "absolute", left: "7%", right: "7%", top: `${vert ? 70 : 90}%`, translate: "0 -50%", scale: String(entra), textAlign: "center", fontSize: px, lineHeight: 1.15, letterSpacing: "-0.01em" }}>
      {palabras.map((p, i) => (
        <span key={i} style={{ color: i === actual ? plan.acento : "white", WebkitTextStroke: `${px * 0.2}px #0B0B0F`, paintOrder: "stroke fill" }}>
          {p}
          {i < palabras.length - 1 ? " " : ""}
        </span>
      ))}
    </div>
  );
};

// Una palabra a la vez, grande y en mayúsculas.
const Palabra = ({ sub, t, plan }: { sub: Sub; t: number; plan: Plan }) => {
  const vert = plan.H >= plan.W, texto = sub.texto.replace(/[.,;:…"“”«»]/g, "").toUpperCase();
  const px = Math.min(vert ? 124 : 96, (plan.W * 0.84) / (texto.length * 0.72));
  const entra = interpolate(t - sub.a, [0, 0.09], [0.72, 1], { ...fijo, easing: Easing.out(Easing.back(2.2)) });
  const fuerte = texto.length > 5 || /[!?]/.test(texto);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: `${vert ? 68 : 86}%`, translate: "0 -50%", scale: String(entra), textAlign: "center", fontSize: px, lineHeight: 1, color: fuerte ? plan.acento : "white", WebkitTextStroke: `${px * 0.2}px #0B0B0F`, paintOrder: "stroke fill", filter: "drop-shadow(0 8px 0 rgba(0,0,0,.35))" }}>
      {texto}
    </div>
  );
};

// Título de cuento: letras doradas con borde grueso; cada línea llena el ancho.
const Dorado = ({ e, plan }: P) => {
  const f = useCurrentFrame() - Math.round((e.texto_desde ?? 0) * plan.fps);
  const { fps } = useVideoConfig();
  const vert = plan.H >= plan.W, palabras = (e.texto ?? "").toUpperCase().split(" "), lineas: string[] = [];
  const tope = Math.max(9, ...palabras.map((p) => p.length));
  for (const p of palabras) { const u = lineas.length - 1; if (u >= 0 && `${lineas[u]} ${p}`.length <= tope) lineas[u] += ` ${p}`; else lineas.push(p); }
  return (
    <AbsoluteFill style={{ alignItems: "center", top: `${vert ? 21 : 18}%`, height: 0, overflow: "visible" }}>
      <div style={{ translate: "0 -50%", rotate: "-3deg", textAlign: "center", lineHeight: 1.02 }}>
        {lineas.map((l, i) => {
          const px = Math.min(vert ? 200 : 150, (plan.W * (vert ? 0.84 : 0.6)) / (l.length * 0.7));
          const k = 0.75 + 0.25 * spring({ frame: f - i * 3, fps, config: { damping: 9, stiffness: 190 } });
          return (
            <div key={i} style={{ position: "relative", fontSize: px, scale: String(k), whiteSpace: "nowrap" }}>
              <span style={{ position: "absolute", inset: 0, color: "#2A1206", WebkitTextStroke: `${px * 0.24}px #2A1206`, filter: `drop-shadow(0 ${px * 0.07}px 0 rgba(0,0,0,.4))` }}>{l}</span>
              <span style={{ position: "relative", backgroundImage: "linear-gradient(180deg,#FFF6B8 18%,#FFD23F 48%,#F08A12 82%)", backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent" }}>{l}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const Titulo = ({ e, plan }: P) => {
  const f = useCurrentFrame() - Math.round((e.texto_desde ?? 0) * plan.fps);
  const { fps } = useVideoConfig();
  const vert = plan.H >= plan.W;
  if (plan.pro) {
    const v = interpolate(f, [4, 20], [0, 100], { ...fijo, easing: Easing.bezier(0.16, 1, 0.3, 1) });
    return (
      <div style={{ position: "absolute", left: "5%", top: vert ? "8%" : "5%", maxWidth: "88%", clipPath: `inset(0 ${100 - v}% 0 0)`, backgroundColor: "white", color: NEGRO, borderLeft: `12px solid ${plan.acento}`, padding: "16px 38px 16px 34px", fontSize: 46, lineHeight: 1.25 }}>
        {e.texto}
      </div>
    );
  }
  // El primer cuadro ya se ve legible: es la portada y el gancho sin sonido.
  const s = 0.8 + 0.2 * spring({ frame: f, fps, config: { damping: 9, stiffness: 190 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", top: `${vert ? 20 : 10}%`, height: 0, overflow: "visible" }}>
      <div style={{ translate: "0 -50%", scale: String(s), rotate: `${(1 - s) * -14}deg`, maxWidth: "84%", textAlign: "center", backgroundColor: plan.acento, color: NEGRO, borderRadius: 18, padding: "26px 36px", fontSize: vert ? 84 : 64, lineHeight: 1.1, letterSpacing: "-0.02em", boxShadow: "0 14px 0 rgba(0,0,0,.28)" }}>
        {e.texto}
      </div>
    </AbsoluteFill>
  );
};

const Decision = ({ e, plan }: P) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vert = plan.H >= plan.W;
  const d = e.decision as NonNullable<Escena["decision"]>;
  const queda = interpolate(f, [0, e.frames], [100, 0], fijo);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: `${vert ? 25.8 : 36}%`, height: 18, width: `${queda}%`, backgroundColor: plan.acento }} />
      <div style={{ position: "absolute", left: vert ? "11%" : "7%", width: vert ? "74%" : "86%", top: vert ? "28%" : "40%", display: "flex", flexDirection: vert ? "column" : "row", gap: vert ? 36 : 115 }}>
        {(["a", "b"] as const).map((k, i) => {
          const s = spring({ frame: f - 5 - i * 7, fps, config: { damping: 13, stiffness: 150 } });
          // Las opciones laten por turnos para invitar a elegir.
          const late = f > 40 ? 1 + 0.025 * Math.max(0, Math.sin(((f - 40) / fps) * Math.PI * 1.6 + i * Math.PI)) : 1;
          const texto = d[k];
          const px = texto.length > 34 ? 42 : texto.length > 22 ? 52 : 64;
          return (
            <div key={k} style={{ flex: vert ? undefined : 1, height: vert ? 250 : 280, display: "flex", alignItems: "center", gap: 34, padding: "0 36px 0 52px", borderRadius: 28, color: NEGRO, backgroundColor: i ? "white" : plan.acento, translate: `${(1 - s) * (i ? 900 : -900)}px 0`, scale: String(late), boxShadow: "0 12px 0 rgba(0,0,0,.28)" }}>
              <span style={{ fontSize: 134 }}>{k.toUpperCase()}</span>
              <span style={{ fontSize: px, lineHeight: 1.12, letterSpacing: "-0.01em" }}>{texto}</span>
            </div>
          );
        })}
      </div>
    </>
  );
};

export const Rotulos = ({ e, plan }: P) => {
  const t = useCurrentFrame() / plan.fps;
  const sub = e.subs.find((s) => t >= s.a && t < s.b);
  const conTexto = e.texto && t >= (e.texto_desde ?? 0) && t < (e.texto_hasta ?? Number.POSITIVE_INFINITY);
  return (
    <AbsoluteFill>
      {e.decision ? <Decision e={e} plan={plan} /> : null}
      {conTexto ? plan.titulares === "dorado" ? <Dorado e={e} plan={plan} /> : <Titulo e={e} plan={plan} /> : null}
      {sub ? plan.subtitulos === "palabra" ? <Palabra sub={sub} t={t} plan={plan} /> : <Subtitulo sub={sub} t={t} plan={plan} /> : null}
    </AbsoluteFill>
  );
};
