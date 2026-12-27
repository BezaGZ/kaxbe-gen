# Escenas

## Opción A: animación propia (HTML/SVG)

Un solo archivo HTML contiene al personaje y todas las escenas; `archivo.html#3` pide la escena 3.

La página define `window.dibujar(t, dur)`, que pinta el instante `t` en segundos. Con `al_ritmo` en el plan recibe además `golpes`, los segundos en que suena la música. El script la llama cuadro por cuadro, así que todo debe depender de `t`: nada de `setTimeout`, animaciones CSS ni `Math.random()`.

```html
<!doctype html><meta charset="utf-8">
<style>html,body{margin:0}svg{display:block;width:100vw;height:100vh}</style>
<svg id="s" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice"></svg>
<script>
const S=Math.sin, cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ez=x=>1-Math.pow(1-cl(x),3);
function heroe(x,y,k,t,o={}){            // el personaje, siempre desde aquí
  const y2=y+S(t*3)*4, ojo=(t%2.7)<.12?.1:1;  // respira y parpadea
  return `<g transform="translate(${x} ${y2}) scale(${k})">...</g>`;
}
const E={ 1:(t,d)=>fondo(t)+heroe(540,1250,1.4,t), 2:(t,d)=>/* ... */'' };
const n=+(location.hash.slice(1)||1);
window.dibujar=(t,d)=>{document.getElementById('s').innerHTML=E[n](t,d)};
dibujar(1,3);
</script>
```

Para que se vea animado y no como una lámina:
- **Siempre algo vivo**: respiración, parpadeo, lluvia, luz.
- **Una acción principal por escena**, que empieza antes de 0.5 s. Si el personaje salta, se asusta, llega o camina, usa los gestos de `animacion.md` en vez de moverlo con `ez`: se prepara, actúa y se asienta.
- **Cambia el tamaño del plano** entre escenas: detalle, medio, general. Dos seguidas iguales se sienten como una sola.
- **Expresiones por parámetro** (`{susto:1, mira:-1}`): ojos grandes y boca abierta se leen desde lejos.
- **Paleta corta**: fondo oscuro o claro, el color dueño del personaje y un acento para lo extraño.

Zonas en vertical (1080x1920): el rótulo ocupa y 300 a 460 y los subtítulos y 1290 a 1400. Deja caras y textos fuera de ahí.

Con `decision`, la barra y las cajas van de y 495 a 1075 y no salen subtítulos: pon al personaje pequeño entre y 1130 y 1700, con la cara arriba de 1500.

En horizontal (1920x1080) usa `viewBox="0 0 1920 1080"`: rótulo de y 60 a 160, subtítulos cerca de y 970 y cajas de y 430 a 710. No recortes la versión vertical; vuelve a acomodar las escenas.

## Opción B: componente de Remotion

Para lo que el HTML hace difícil: gráficos que crecen, mapas, texto con movimiento, 3D. En el plan: `"remotion": "../personaje/Ventas.tsx#Barras"`.

```tsx
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export const Barras = ({ dur }: { dur: number }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const alto = interpolate(t, [0.2, 1], [0, 600], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill><div style={{ width: 200, height: alto, backgroundColor: "#377C55" }} /></AbsoluteFill>;
};
```

Antes de escribirlo, corre `python scripts/motor_remotion.py preparar`: deja el motor listo e imprime dónde están las skills oficiales de Remotion. Lee `remotion-markup/SKILL.md` y solo la guía que necesites. De ellas toma cómo escribir la escena; el proyecto, el render, los subtítulos y el audio ya los resuelve `render.py`, así que no crees otro proyecto ni abras Studio.

Reglas del componente:
- Puede importar archivos tuyos si están en su misma carpeta (`./perro`), y `../mundo3d` para un personaje 2D en mundo 3D. También `remotion`, `react`, `@remotion/transitions`, `gsap` con `@remotion/gsap`, y `three` con `@remotion/three` y `@react-three/fiber`.
- Todo sale de `useCurrentFrame()`: nada de animaciones CSS ni `Math.random()`.
- No pongas audio, rótulos ni subtítulos: van en el plan.

## Opción C: clips de un generador

Trabaja en dos pasos, imagen y después animación. Así el estilo y el personaje se aprueban antes de gastar créditos de video.

**Imagen** (`prompt_imagen`), en inglés porque los modelos lo siguen mejor:
```
[descripción fija del personaje], [acción], [lugar]. [tipo de plano], [ángulo].
[luz y hora]. [estilo visual, igual en todas]. Vertical 9:16. No text, no watermark.
```
Adjunta siempre la hoja de referencia del personaje.

**Animación** (`prompt_video`), a partir de esa imagen:
```
[una sola acción]. [un solo movimiento de cámara: slow push-in / pan left / static].
[qué se mueve en el ambiente]. Keep character and background consistent.
```

- Clips de 3 a 5 s, con una acción. Pide 1 s más de lo necesario: el script recorta el inicio, donde suele fallar.
- No pidas texto dentro del video; el script pone los rótulos.
- Si la mano o la cara se deforma dos veces, cambia el plano en vez de insistir.

### Generadores (revisado en diciembre de 2026)

Cambia cada mes: busca precios y versiones actuales antes de recomendar uno.

| Herramienta | Prueba gratis | Clip máximo | Para qué |
|---|---|---|---|
| Google Flow (Gemini Omni Flash) | 50 créditos al día | 15 s | Empezar sin pagar, trae audio |
| Runway | 125 créditos, una vez | según modelo | Varios modelos y editor juntos; tiene conector para Claude |
| Kling | varía, confírmalo | 30 a 45 s | Clips largos |

Sora cerró en 2026; ignora guías que aún lo recomiendan. Si hay un conector de video activo en la sesión, úsalo y avisa el costo antes de generar. Si no, entrega los prompts y espera los clips.

## Opción D: imágenes y capturas

`encuadre: "llenar"` para ilustraciones y `"contener"` para capturas de pantalla. Con `resaltar`, la cámara se acerca a esa zona. Abre la imagen para medir las fracciones; no las adivines.
