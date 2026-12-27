# Personaje 2D en mundo 3D

Escenario en tres dimensiones con línea negra y luz de caricatura, y personajes dibujados en plano que siempre miran a la cámara. La cámara puede volar, el fondo se desenfoca y hay sombras de verdad.

**Cuándo sí**: historias con un lugar que importa (un pueblo, una cueva, una calle), persecuciones, revelaciones. **Cuándo no**: didácticos de sistemas, ráfagas rápidas o cuando urge; dibujar una escena toma más trabajo y el video tarda más.

## Escena

`"remotion": "Plaza.tsx#Plaza"`. Puedes repartirla en varios archivos de la misma carpeta (`./ceniza`).

```tsx
import { Arbol, Casa, Lampara, Mundo, Personaje, Suelo, type Toma } from "../mundo3d";
import { perro } from "./perro";   // (t) => "<path .../>..."

const camara: Toma[] = [
  { t: 0, en: [0, 2.4, 13], mira: [0, 2, 0] },                                  // plano general
  { t: 1.6, en: [-1.4, 1.5, 5], mira: [-0.9, 1, 0], lente: 36, desenfoque: 12 }, // llega aquí en 1.6 s
  { t: 2.6, corte: true, en: [2.6, 1.7, 5.4], mira: [1, 1.2, 0], lente: 34 },    // salta
];
export const Plaza = ({ dur }: { dur: number }) => (
  <Mundo luz="noche" camara={camara} golpes={[3]}>
    <Suelo tipo="adoquin" medida={[60, 24]} />
    <Casa en={[0, 0, -7]} pared="#d9775a" />
    <Arbol en={[-3.4, 0, -4]} />
    <Personaje svg={perro} vista={[-60, -60, 520, 420]} piso={340} alto={1.1} en={(t) => [-2 + t, 0, 0]} />
    <Lampara en={[-2, 1.4, 1]} parpadeo={1} />
  </Mundo>
);
```

`../mundo3d` se escribe así siempre. Medidas en metros: `y` hacia arriba, suelo en 0, y la cámara mira hacia `-z`.

### Mundo

| Propiedad | Qué hace |
|---|---|
| `luz` | `dia`, `atardecer`, `noche`, `interior`; o ajustada: `{...LUCES.noche, sol: [140, 30]}` (azimut: 0 del fondo, 90 de la derecha, 180 de atrás de la cámara) |
| `camara` | Lista de tomas. `t` es cuándo **llega**. `viaje` limita lo que dura el movimiento; `giro` inclina; `foco` elige el punto nítido; `empuje` es el acercamiento lento mientras espera |
| `sigue` | `(t) => [x, 0, 0]`: la cámara acompaña ese punto y las tomas se escriben alrededor de `[0, 0, 0]` |
| `golpes` | Segundos en que la imagen se sacude |
| `tinta` | Grosor de la línea: 1 normal, 0 sin línea |
| `sombras` | `{centro, radio}` de la zona con sombra. Achícala en lugares pequeños |
| `calidad` | `auto`; usa menos muestras si no hay tarjeta gráfica |

### Personaje

| Propiedad | Qué hace |
|---|---|
| `svg` | Función de `t` que devuelve el dibujo. Sirve la misma función de tus escenas HTML. **Quita la elipse de sombra**: aquí la pone él |
| `vista`, `piso`, `alto` | Recorte del dibujo, altura donde pisan los pies y metros que mide el recorte |
| `en` | Lugar fijo o función de `t` |
| `espejo`, `giro`, `contorno`, `px` | Voltear, inclinar, grosor del contorno (0 si ya lo trae) y resolución; sube `px` a 1800 en primeros planos |
| `pluma` | En lugar de `svg`: gente ya dibujada, `(p, t) => bodyFront(p, townsfolk(1), { mode: "stand", expr: "grin" })`. `bodySide` camina con `phase`. Expresiones y ropa, en `assets/remotion/src/mundo3d/gente.ts` |

### Escenario

Piezas: `Suelo` (`pasto`, `adoquin`, `piedra`, `madera`, `tierra`), `Casa`, `Arbol`, `Roca`, `Agua`, `Nube`, `Lampara`, y `bulto(semilla)` para formas irregulares. Lo demás son mallas normales de three.js con `meshLambertMaterial`: reciben la luz y la línea solas.
- Algo que brilla: `meshBasicMaterial` con color mayor que 1 (`[6, 3.6, 1.4]`) y una `Lampara` al lado.
- Algo sin línea (humo, luces): `layers={SIN_TINTA}`.
- Paredes que tapan la cámara: bórralas o muévelas; no hay corte automático.

## Que se vea bien

1. **Tres distancias en cada plano**: algo cerca que enmarque, el personaje y un fondo. Sin eso el 3D no se nota.
2. Desenfoque de 8 a 14 en planos cercanos y 0 en generales.
3. Cambios grandes de encuadre, con corte; los demás, viajes de 0.6 a 1.4 s. Nunca una cámara quieta: `empuje` lo evita.
4. El personaje parpadea, respira y reacciona un instante **antes** de la palabra que lo nombra.
5. De noche, el personaje necesita una luz cerca o se pierde.
6. Revisa que nada se lea mal: una rama cortada por el borde o un poste detrás de la cabeza confunden.

## Tiempo

Con tarjeta gráfica (cualquier Mac) es mucho más rápido; sin ella tarda de 1 a 3 segundos **por cuadro**. Escribe todas las tomas, revisa un cuadro de cada una y genera el video completo una sola vez. Para revisar rápido, baja `duracion` de la escena o pon `tinta={0}` y quita el desenfoque.

El método viene de claude-animated-shorts (MIT). Detalle en `skills/ORIGEN.md`.
