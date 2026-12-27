import "@fontsource/inter/500.css";
import "@fontsource/inter/800.css";
import "@fontsource/jetbrains-mono/400.css";
import { Composition } from "remotion";
import type { Plan } from "./tipos";
import { Video } from "./Video";

const vacio: Plan = { W: 1080, H: 1920, fps: 30, pro: false, acento: "#FFD23F", fondo: "#14161C", subtitulos: "grupos", titulares: "etiqueta", escenas: [] };

export const Raiz = () => (
  <Composition
    id="Video"
    component={Video}
    defaultProps={vacio}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    calculateMetadata={({ props }) => ({
      width: props.W,
      height: props.H,
      fps: props.fps,
      durationInFrames: Math.max(1, props.escenas.reduce((s, e) => s + e.frames, 0)),
    })}
  />
);
