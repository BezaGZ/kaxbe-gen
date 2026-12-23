import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { AbsoluteFill } from "remotion";
import { Rotulos } from "./Rotulos";
import type { Escena, Plan } from "./tipos";
import { Visual } from "./Visual";

const TRANS = 10; // cuadros: se nota el cambio sin frenar el ritmo

// biome-ignore lint: las presentaciones tienen tipos de props distintos
const presentacion = (t: Escena["transicion"]): any =>
  t === "deslizar" ? slide({ direction: "from-right" }) : t === "barrido" ? wipe({ direction: "from-left" }) : fade();

export const Video = (plan: Plan) => (
  <AbsoluteFill style={{ backgroundColor: plan.fondo, fontFamily: "Inter, sans-serif", fontWeight: 800 }}>
    <TransitionSeries>
      {plan.escenas.flatMap((e, i) => {
        const sig = plan.escenas[i + 1];
        // La escena que sale se alarga lo que dura la transición: así la voz no se corre.
        const extra = sig && sig.transicion !== "corte" ? TRANS : 0;
        const partes = [
          <TransitionSeries.Sequence key={i} name={`Escena ${i + 1}`} durationInFrames={e.frames + extra}>
            <Visual e={e} plan={plan} n={i + 1} />
            <Rotulos e={e} plan={plan} />
          </TransitionSeries.Sequence>,
        ];
        if (extra)
          partes.push(
            <TransitionSeries.Transition
              key={`t${i}`}
              presentation={presentacion(sig.transicion)}
              timing={linearTiming({ durationInFrames: TRANS })}
            />,
          );
        return partes;
      })}
    </TransitionSeries>
  </AbsoluteFill>
);
