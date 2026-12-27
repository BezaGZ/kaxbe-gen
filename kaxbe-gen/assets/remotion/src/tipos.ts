export type Sub = { texto: string; a: number; b: number };
export type Escena = {
  frames: number;
  golpes: number[]; // segundos, dentro de la escena, en que suena cada golpe
  narracion?: string;
  texto?: string;
  texto_desde?: number; // segundo en que sale el rótulo
  texto_hasta?: number;
  subs: Sub[];
  decision?: { a: string; b: string };
  transicion: "corte" | "fundido" | "deslizar" | "barrido";
  animacion?: string;
  remotion?: string;
  lottie?: string;
  clip?: string;
  recorte: number;
  imagen?: string;
  ancho?: number;
  alto?: number;
  encuadre: "llenar" | "contener";
  movimiento: "acercar" | "alejar" | "izquierda" | "derecha" | "fijo";
  resaltar?: [number, number, number, number];
  tarjeta?: { titulo: string; subtitulo?: string; puntos?: string[] };
  comando?: { lineas: string[] };
  visual: string;
};
export type Plan = {
  W: number;
  H: number;
  fps: number;
  pro: boolean;
  acento: string;
  fondo: string;
  subtitulos: "grupos" | "palabra" | "caja";
  titulares: "etiqueta" | "dorado" | "oscuro";
  escenas: Escena[];
};
