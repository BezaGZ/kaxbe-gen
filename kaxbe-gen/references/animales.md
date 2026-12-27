# Animales y pueblos en 3D

Del mismo estilo que los muñecos y en la misma escena `remotion`. Un animal puede ser mascota, vecino o **el lugar donde vive todo el pueblo**: solo cambia `alto`.

```tsx
import { Animal, alturaLomo, Cartel, Casita, LUCES, Mundo } from "../mundo3d";

<Animal tipo="pato" en={[0, 0, 0]} giro={-20} habla={[[0.4, 0.9]]} gestos={[
  { t: 0, hace: "sentarse", cara: "normal", mira: "frente" },
  { t: 1.2, cara: "enojo" },
]} />
```

| Propiedad | Qué hace |
|---|---|
| `tipo` | `perro`, `gato`, `pato`, `gallina`, `rana` o `cubito` (ayudante cuadrado, para explicar cosas) |
| `alto` | Metros. Mascota: de 0.3 a 0.9. Gigante: 60; más de 6 y se mueve despacio |
| `color`, `detalle`, `collar` | Cuerpo; hocico, panza o pico; y collar en perro y gato |
| `en`, `giro`, `gestos`, `habla`, `semilla` | Igual que en `Muneco` |
| `menea` | 0 a 1: mueve la cola, incluso dormido |
| `children` | Lo que va montado en el lomo, en metros. Respira y se sacude con él |

**`hace`**: `quieto`, `caminar`, `sentarse`, `echarse`, `saltar`, `rascarse`, `sacudirse`, `escarbar`, `celebrar`.
**`cara`**: `normal`, `feliz`, `triste`, `susto`, `enojo`, `duda`, `dormido`.

Otro animal: arma uno con `bulto`, esferas y cilindros en la misma escena, con ojos grandes y blancos para que combine.

## Un mundo encima de un animal

```tsx
const LEJOS = { ...LUCES.dia, suave: 1, cerca: 130, lejos: 900 };   // sin esto la niebla tapa al gigante

<Mundo luz={LEJOS} tinta={0} sombras={{ centro: [0, 20, 0], radio: 46 }} camara={[
  { t: 0, en: [16, 50, 36], mira: [0, 27, -4], lente: 40 },
  { t: dur * 0.95, en: [70, 50, 100], mira: [-1, 21, 6], lente: 42, viaje: dur * 0.72 },
]}>
  <Agua en={[0, 3.5, 0]} medida={[900, 900]} />
  <Animal tipo="perro" alto={60} en={[0, 0, 0]} gestos={[{ t: 0, hace: "echarse", cara: "dormido" }]}>
    {casas.map(([x, z], i) => <Casita key={i} en={[x, alturaLomo(60, x, z) - 0.6, z]} />)}
  </Animal>
</Mundo>
```

- `alturaLomo(alto, x, z)` da la altura del lomo en ese punto. A 60 m caben casas en `x` de -7 a 7 y `z` de -26 a 8.
- **Escenas con gente**: no las pongas en el lomo curvo. Haz una calle plana del color del animal, de unos 19 m de radio, y al fondo asoma su cabeza o su cola: el mismo `Animal` de 60 m, más abajo y más atrás, dentro de un `<group position={[2, -29, -17]}>` con `giro={180}`.
- Repite una seña del animal en cada escena (mechones, collar, cola) para que no se olvide dónde están.

Lo mismo sirve para cualquier lugar imposible: el mundo entero en una pieza y una calle a la altura de la gente.

## Piezas

| Pieza | Para qué |
|---|---|
| `Casita` | Casa de juguete: `ancho`, `alto`, `fondo`, `pared`, `techo`, `puerta`, `luz` de 0 a 1, `chimenea` |
| `Cartel` | Letrero con postes: `lineas={["PROHIBIDO", "ESCARBAR"]}`, `medida`, `alto` |
| `Letras` | Solo el texto, para placas, contratos o papeles. `[texto, tamaño]` da el tamaño de una línea |
| `Sillon` | Dos plazas; asiento a 0.45 m |

Las de `munecos.md` y `mundo3d.md` también sirven.

## Encuadre vertical

La pantalla es angosta. Con `lente: 42`, a 5 m de distancia solo caben unos 2.1 m de ancho.

- Dos personajes: a 1.5 m entre ellos y la cámara a 5.5 m o más.
- Un letrero de 1.4 m junto a alguien: cámara a 6 m. O primero los dos y luego corte a la cara.
- Texto en el suelo: cámara alta, y que quede en la mitad de arriba; abajo va el subtítulo.
- Casas a los lados: a 3.7 m del centro y de 4 m para atrás. Más lejos no salen.

Guardar a un animal con nombre: `mis-personajes.md`.
