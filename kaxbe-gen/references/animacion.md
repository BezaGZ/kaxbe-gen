# Animación: qué usar y cómo

Lee esto antes de dibujar. Elige el estilo con la respuesta de la persona y abre solo las guías de ese estilo.

## 1. Del estilo pedido a la herramienta

| La persona elige | Campo en la escena | Hecho con | Lee |
|---|---|---|---|
| **Dibujo animado** | `animacion` | HTML/SVG con GSAP y `gestos.js` | `escenas.md` (opción A) y `skills/lottiefiles/motion-design.md` |
| **Personaje dibujado en un mundo 3D** | `remotion` | `mundo3d`, sobre Three.js | `mundo3d.md` |
| **Muñecos en 3D**, con animales y pueblos | `remotion` | `mundo3d` con `Muneco` y `Animal`, sobre Three.js | `munecos.md` y `animales.md` |
| **Muñecos de tela, de noche**, para suspenso y terror | `remotion` | `mundo3d` con `Muneco acabado="tela"`, `Tela` y la luz `miedo` | `terror.md` y `munecos.md` |
| **Hecho a mano** (tinta, acuarela, manga, sombras, recorte, pizarra, libreta) | `animacion` | HTML/SVG con `estilos.js` | `estilos.md` |
| **Producto u objeto en 3D** | `remotion` | Three.js | `skills/threejs/react-three-fiber.md`, `lighting.md` y `materials.md` |
| **Letras y formas en movimiento** | `remotion` | Remotion con GSAP | `skills/gsap/timeline.md` y `plugins.md` (SplitText, MorphSVG) |
| **Explicación con diagramas, gráficas o fórmulas** | `manim` | Manim | `skills/manim/manim.md` y la regla que toque en `rules/` |
| **Bloques de anuncio ya diseñados** | `hyperframes` | HyperFrames | `hyperframes.md` |
| **Logotipo que se construye con líneas** | `animacion` | HTML/SVG con `marca.js` | `marca.md` |
| **Mapa** | `remotion` o `animacion` | Remotion | la guía `remotion-maps` que imprime `motor_remotion.py preparar`; si basta una ubicación, dibuja el mapa en SVG |
| **Un archivo de LottieFiles** | `lottie` | Lottie | nada: pon el `.json` |
| **Realista** | `clip` | Generador de video | `escenas.md` (opción C) |

Se pueden mezclar en un mismo video, pero usa un estilo principal y como mucho uno de apoyo. Cambiar de estilo en cada escena se siente como varios videos pegados.

Todas las herramientas se instalan solas la primera vez que hacen falta. No le pidas a la persona que las elija por su nombre: pregunta por el resultado ("producto girando en 3D"), no por "Three.js".

## 2. El ánimo

El ánimo decide cómo se mueve todo. Uno por video, guardado en `perfil.md` o en `serie.md`.

| Ánimo | Se siente | Para |
|---|---|---|
| `jugueton` | Rebota y se pasa un poquito | Historias, ráfagas, personajes |
| `energico` | Rápido, con golpes | Anuncios de oferta, ganchos |
| `elegante` | Lento, sin rebote | Perfume, joyería, marcas premium |
| `serio` | Limpio, casi sin rebote | Sistemas, tutoriales, empresas |

En escenas HTML, pásalo a `gestos.guion(..., {animo: "jugueton"})`. En las demás, usa esas duraciones y ese rebote.

## 3. Antes de animar, responde

1. ¿Qué debe sentir quien lo ve en esta escena?
2. ¿Quién es el protagonista del plano? Solo uno se mueve fuerte; lo demás acompaña.
3. ¿Tiene las tres capas? Acción principal, reacción (cola, ropa, sombra, polvo) y fondo vivo (luz, lluvia, respiración).
4. ¿Se prepara, actúa y se asienta? Sin preparación, el movimiento parece accidente; sin asentarse, parece máquina.
5. ¿La salida es más rápida que la entrada?
6. ¿Hay un silencio? Una pausa de 0.3 a 0.6 s antes del golpe lo hace más fuerte.

Las tablas de duración de LottieFiles son para botones y aplicaciones. En video, multiplícalas por 1.5 a 2: la persona mira desde el teléfono y no controla el ritmo.

## 4. Gestos listos para escenas HTML

```html
<script src="gsap.min.js"></script><script src="gestos.js"></script>
```

`render.py` pone los dos archivos junto a la página al generar; no los copies ni los enlaces de internet. Por eso la página no se mueve si se abre suelta en el navegador: revísala generando la escena.

```js
const F = gestos.guion({ foco: gestos.cuerpo({ x: -150, y: 1250 }) }, (g, e) => {
  let t = g.llegar(e.foco, 0, { x: 380 });        // cada gesto devuelve cuándo termina
  t = g.salto(e.foco, t + 0.2, { alto: 260, x: 640 });
  t = g.susto(e.foco, t + 0.2);
  g.caminar(e.foco, t, { x: 900, dur: 1.2 });
}, { animo: "jugueton" });
window.dibujar = (t, d) => { const e = F(t).foco; /* <g transform="${gestos.poner(e)}"> */ };
```

| Gesto | Qué hace |
|---|---|
| `llegar(c, t, {x, y, dur})` | Entra y se asienta |
| `salto(c, t, {alto, x})` | Se agacha, salta, cae aplastado y se asienta; la cola llega tarde |
| `susto(c, t, {atras, queda})` | Brinca hacia atrás; `c.susto` va de 0 a 1 para ojos y boca |
| `caminar(c, t, {x, dur, pasos})` | Avanza; mueve las patas con `Math.sin(c.paso * Math.PI)` |
| `suave(c, t, {...})` | Cambia cualquier valor sin rebote: mirada, luz, cámara |

`cuerpo()` trae `x, y, sx, sy, rot, cola, susto, paso`; agrega los que necesites. Dibuja al personaje con los **pies en el origen (0, 0)** para que se aplaste contra el suelo. Con `g.tl` agregas movimientos propios de GSAP.

Una escena con varios comportamientos usa un `guion` por escena, creado al cargar y no dentro de `dibujar`.

## 5. Reglas que evitan saltos en el video

- El video se dibuja cuadro por cuadro y en desorden. Nada de `Math.random()`, `setTimeout`, `useFrame()`, animaciones CSS ni `repeat: -1`.
- **Dos movimientos no pueden cambiar la misma propiedad a la vez.** `gestos.js` se detiene y dice cuáles son. En Remotion con GSAP nadie avisa, así que revísalo tú.
- En componentes de Remotion usa `useGsapTimeline` de `@remotion/gsap`, no `gsap.to` suelto.
- ScrollTrigger, Draggable y todo lo que depende de un clic o de bajar la página no sirve en video.
- En 3D: `ThreeCanvas` de `@remotion/three`, con `width` y `height`, y todo calculado desde `useCurrentFrame()`. Deja libre el 20 % de cada lado para que el objeto no toque los bordes al girar.
- En Manim no hay que usar `MathTex` ni `Tex` si LaTeX no está instalado: pesa varios GB. Usa `Text` con símbolos (`x²`, `√`, `π`). En vertical el cuadro mide 8 de ancho por 14.2 de alto; deja sin nada importante la franja `y` de 3.6 a 5, donde va el rótulo.
- En Manim pon siempre `font="Inter"` u otra letra instalada en `Text`, o saldrá una con remates.

## 6. Revisa el diseño

Con la hoja de cuadros abierta, busca lo que hace que algo parezca plantilla:

- ¿Este video podría ser de cualquier otra marca o historia? Entonces falta un detalle propio: su color, su objeto, su lugar.
- ¿Se sabe qué mirar primero en cada cuadro? Un solo elemento manda por tamaño o por color.
- ¿El color de acento está solo en lo importante? Repartido por todos lados deja de señalar.
- ¿Las letras se leen en un teléfono? Contraste de 4.5 a 1 y un máximo de dos tipos de letra.
- ¿Todo entra igual (aparece y sube)? Cambia al menos la entrada del momento principal.
- ¿Hay degradados morados, tarjetas flotantes o brillos que nadie pidió? Quítalos.
- ¿Sobra un efecto? Uno fuerte vale más que tres juntos.

Estos puntos vienen de Impeccable, que está hecha para páginas y aplicaciones; aquí solo se usa lo que sirve en video.
