# Suspenso y terror con muñecos de tela

Muñecos que parecen hechos a mano, con ropa tejida y mezclilla, en lugares de ladrillo, madera y óxido. Noche azul afuera y una lámpara cálida cerca. El molde de la historia está en `premisa.md`, "Algo normal que falla"; las partes con A y B, en `partes.md`.

**Cuándo sí**: terror y suspenso por partes, misterio, Navidad o Día de Muertos. **Cuándo no**: humor rápido, donde se entiende mejor el muñeco liso con luz clara.

## Escena

```tsx
import { Lampara, Muneco, Mundo, Tela } from "../mundo3d";

export const Noche = ({ dur }: { dur: number }) => (
  <Mundo luz="miedo" tinta={0} sombras={{ radio: 4 }} camara={[
    { t: 0, en: [0.35, 1.5, 4.7], mira: [0.1, 1.5, -0.4], lente: 40 },
    { t: dur, en: [0.25, 1.5, 4], mira: [0.1, 1.5, -0.4], lente: 40 },
  ]}>
    <mesh position={[0, 1.7, -2]} receiveShadow><boxGeometry args={[9, 3.4, 0.2]} /><Tela tipo="ladrillo" color="#7d5546" /></mesh>
    <mesh position={[0, -0.05, 0]} receiveShadow><boxGeometry args={[9, 0.1, 7]} /><Tela tipo="baldosa" color="#8f6a55" /></mesh>
    <Muneco en={[0, 0, 0]} acabado="tela" tejido={{ tipo: "punto", adorno: true }} pelo="rizos"
      ropa={{ tipo: "pijama", color: "#a8242b", detalle: "#f1e6d2", pantalon: "#46506b" }}
      gestos={[{ t: 0, hace: "quieto", cara: "duda" }, { t: 1.2, hace: "asustarse", cara: "susto" }]} />
    <Lampara en={[0.9, 2.3, 0.6]} color="#ffcf98" fuerza={3.4} alcance={6} parpadeo={0.3} />
  </Mundo>
);
```

### `Tela`

Va dentro de cualquier malla en lugar de `meshLambertMaterial`. La trama sale de una fórmula, sin imágenes, y mide lo mismo en todas las piezas.

| `tipo` | Para qué |
|---|---|
| `punto` | Suéteres, gorros, bufandas. `adorno` pone grecas del color `color2` |
| `costal` | Sacos, tapetes, lazos |
| `mezclilla`, `fieltro`, `estambre` | Pantalón; piel y zapatos; pelo |
| `ladrillo`, `madera`, `baldosa`, `concreto` | Paredes, muebles y pisos. `volteada` acuesta las tablas |
| `oxido` | Barandas, botes, tubos. `color2` es la mancha |

`escala` agranda la trama y `doble` pinta las dos caras de algo abierto, como un bote.

### Muñeco de tela

`acabado="tela"` cambia todo el muñeco: superficie lisa, ropa tejida, pantalón de mezclilla, pelo de estambre. `tejido={{ tipo, adorno }}` escoge la ropa. Los colores de ropa, detalle, pantalón, zapatos y pelo deben ser distintos entre sí: la tela se reparte por color.

## Luz

- `luz="miedo"` es noche casi negra. Todo lo que deba verse lleva una `Lampara` a menos de 2 m, con `fuerza` de 2 a 4.
- La lámpara va casi blanca (`#ffcf98`). Una muy naranja vuelve rojo el ladrillo y la piel.
- Colores apagados en paredes y pisos. El único color fuerte es el del objeto que da miedo.
- `parpadeo` sube conforme avanza la historia: 0.3 al inicio, 1 al final.
- Dentro de un cuarto, `cielo={false}`.

## Planos

1. **El objeto sale en todos los planos o deja huella** (su sombra, una manga). Cada vez más cerca y en un lugar más íntimo.
2. General para ubicar, objeto de cerca, cara, objeto otra vez. De 2 a 4 s por plano.
3. La cámara se acerca despacio y nunca se queda quieta. Sin sacudidas, salvo un golpe por video.
4. Lo que da miedo se mueve poco: una manga que sube en cuatro segundos asusta más que un salto.
5. Un primer plano de la cara a menos de 1.5 m corta el pelo; quédate entre 1.6 y 2.1 m.

## Letras

En el plan: `"subtitulos": "caja"`, `"titulares": "oscuro"` y `"musica": "tension"`. Los subtítulos van chicos y arriba, con la palabra de ahora en una caja negra. Deja libre esa franja, el 17% de arriba. La escena con `decision` sale con tarjetas negras que se encienden cuando la voz dice cada una: escribe la narración como "Opción A: … Opción B: …", en ese orden.

La voz va baja y lenta (`velocidad` 1.0), con pausas de medio segundo antes de cada cambio.

Sin tarjeta gráfica tarda como los demás muñecos: cerca de medio minuto por segundo de video.
