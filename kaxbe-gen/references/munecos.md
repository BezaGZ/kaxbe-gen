# Muñecos en 3D

Personajes completos de pocas caras, con brazos, manos, ojos, boca, lágrimas y ropa, en lugares del mismo estilo. Giran la cabeza, corren, lloran y se abrazan. Van en una escena `remotion`.

**Cuándo sí**: historias de humor contadas por un narrador, anécdotas, dramas exagerados, dos o tres personajes que reaccionan. **Cuándo no**: realismo, o cuando urge. Mascotas, animales gigantes, casitas y letreros: `animales.md`. Suspenso, o muñecos que parezcan tejidos: `terror.md`.

Si la persona trae un video de otro creador como ejemplo, toma el ritmo y el tipo de planos. Los personajes, el guion y los chistes son propios.

## Escena

```tsx
import { Cama, Cuarto, Muneco, type MunecoProps, Mundo } from "../mundo3d";

// Define a cada personaje una vez. Si ya está guardado: import { Chepe } from "../personajes" (mis-personajes.md)
const Chepe = (p: Omit<MunecoProps, "ropa">) => <Muneco piel="#dc9a68" pelo="tupe" bigote semilla={1} ropa={{ tipo: "pijama", color: "#3f86dd" }} {...p} />;

export const Susto = ({ dur }: { dur: number }) => (
  <Mundo luz="cuarto" tinta={0} sombras={{ radio: 4 }} camara={[
    { t: 0, en: [0.4, 1.7, 3.4], mira: [0, 1.2, 0], lente: 42 },
    { t: 1.4, corte: true, en: [0.2, 1.6, 1.7], mira: [0, 1.45, 0], lente: 38, desenfoque: 6 },
  ]}>
    <Cuarto />
    <Cama en={[0.9, 0, -1.3]} />
    <Chepe en={[0, 0, 0]} giro={10} habla={[[1.6, dur]]} gestos={[
      { t: 0, hace: "telefono", cara: "feliz" },
      { t: 1.2, hace: "asustarse", cara: "susto", mira: "frente" },
      { t: 2.4, hace: "manosCabeza", cara: "llanto" },
    ]} />
  </Mundo>
);
```

`tinta={0}` siempre: este estilo no lleva línea negra. Luces hechas para él: `cuarto` (cálida, de adentro) y `luna` (noche azul). Cualquier otra sirve con `luz={{ ...LUCES.dia, suave: 1 }}`.

### Muneco

| Propiedad | Qué hace |
|---|---|
| `en` | Lugar donde pisa, fijo o función de `t`. Si se mueve, los pasos van con la distancia y no patina |
| `giro` | Grados: 0 a la cámara, 90 a la derecha, -90 a la izquierda; `"camino"` sigue su rumbo; o función de `t` |
| `gestos` | Lista en orden: `t`, `hace`, `cara`, `mira` y `tarda`. Lo que no pongas sigue como estaba |
| `habla` | Ratos en que mueve la boca: `[[0.2, 1.8]]` |
| `piel`, `pelo`, `colorPelo` | Pelo: `corto`, `tupe`, `rizos`, `largo`, `mono`, `calvo`, `gorra` |
| `bigote`, `barba`, `lentes`, `aretes` | Sí o no |
| `ropa` | `{tipo, color, detalle, pantalon, zapatos}`. Tipo: `pijama`, `camiseta`, `camisa`, `vestido`, `saco` |
| `alto`, `cuerpo` | Metros (1.75 adulto, 1.2 niño) y ancho (0.85 delgado, 1.35 robusto) |
| `asiento` | Altura del asiento o del colchón, para `sentarse` y `acostarse` |
| `semilla` | Un número distinto por personaje: parpadean y respiran a destiempo |
| `acabado` | `liso` (por defecto) o `tela`: ropa tejida, mezclilla y pelo de estambre (`terror.md`) |

**`hace`**: `quieto`, `platicar`, `saludar`, `senalar`, `pensar`, `encogerse`, `manosCabeza`, `asustarse`, `celebrar`, `llorar`, `abrazar`, `caminar`, `correr`, `sentarse`, `acostarse`, `cruzado`, `telefono`.

**`cara`**: `normal`, `feliz`, `risa`, `triste`, `llanto` (con lágrimas), `susto`, `enojo`, `duda`, `sueno`, `dormido`, `pena`.

**`mira`**: un punto `[x, y, z]`, `"frente"` para ver a la cámara o `null` para soltar la mirada. Primero van los ojos y luego la cabeza.

**Abrazo**: los dos de frente, a 0.37 m, con `giro` 78 y -78 y un poco corridos: `z` 0.085 el que mira a la derecha y -0.085 el otro. Si después ven a la cámara (`mira: [0.3, 1.5, 6]`), se les ve la cara.

### Lugares

`Cuarto`, `Cama` (`cobija` de 0 a 1; colchón a 0.55), `Buro` con lámpara, `Foquitos`, `Puerta` (`abre` de 0 a 1), `Banca`, `Farol`, `ArbolFacetas` (`pino`), `Ciudad`, y las de `mundo3d.md`: `Suelo`, `Roca`, `Nube`, `Lampara`. Lo que falte son cajas, cilindros y `bulto(semilla, 0.2, true)` con `<meshLambertMaterial flatShading />`.

Para seguir a alguien que corre: `<Mundo sigue={(t) => [x(t), 0, 0]}>` y escribe las tomas alrededor de `[0, 0, 0]`.

## Título y subtítulos de este estilo

En el plan: `"subtitulos": "palabra"` (una a la vez, grande) y `"titulares": "dorado"`. El título de la primera escena se quita solo con `"texto_hasta": 2.4`. Si un rótulo adelanta una sorpresa, usa `texto_desde`.

## Que dé risa y se entienda

1. Gancho en una frase con el problema absurdo, y el título grande a la vez.
2. Un lugar y una acción por frase. Planos de 1 a 2.5 s; en una frase larga, corta a la cara.
3. Plano general para saber dónde están, plano cerca para la reacción. La cara cambia un instante **antes** de la palabra.
4. Exagera: del sueño al susto sin punto medio. Una reacción quieta de medio segundo da más risa que otro gesto.
5. Dos personajes se distinguen por silueta, color de ropa y pelo.
6. Revisa que las manos no atraviesen muebles, que nadie quede cortado en el borde y que el subtítulo no tape bocas.

## Tiempo

Sin tarjeta gráfica, como en claude.ai, medimos cerca de medio minuto por segundo de video: 13 s tardaron 6 min. Uno de un minuto pasa de los 25 min, así que **haz un plan por cada 10 a 15 s**, genera los tramos por separado y únelos al final como escenas `clip` con `recorte_inicio: 0` en un plan que lleve la voz, el título y los subtítulos. Los tramos van sin `texto`, sin música y con `subtitulos: false`. Antes de generar, revisa con `--hoja`.
