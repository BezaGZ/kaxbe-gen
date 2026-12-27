# Presentación de marca

Meta: que en menos de un minuto alguien reconozca la marca, entienda qué hace y la recuerde. No vende una oferta: si hay precio, promoción o fecha límite, es un anuncio (`anuncio.md`).

## 1. Lo que necesitas saber

Pregúntalo junto con lo de siempre, en el mismo mensaje, y salta lo que ya dijo o se ve en su material.

1. **¿Qué hace la marca y para quién?** En una frase.
2. **¿Qué material tienes?** Logotipo en SVG, colores con su código, tipo de letra, capturas del sistema con datos de prueba o fotos del producto.
3. **¿Qué dos o tres problemas resuelve?**
4. **¿Con qué frase o dato cierra?** Página, usuario o teléfono, tal como debe salir.
5. **¿Tienes música con permiso de uso?** Si no, usa `pulso`, que viene incluida.

Lo indispensable es el logotipo, qué hace y el cierre. Según lo que falte:

| Falta | Haz esto |
|---|---|
| Logotipo en SVG | Pide el archivo original (.svg, .ai o .pdf) a quien lo diseñó. Si solo hay una imagen con formas sencillas, redibújalo y enséñalo junto al original antes de seguir. Si es complejo, entra completo, sin construirse |
| Capturas o fotos | Usa letras, colores y el símbolo. No inventes pantallas que el sistema no tiene |
| Colores | Tómalos del logotipo y confírmalos |

No rediseñes la marca: ni otra letra, ni otro color, ni el símbolo "mejorado". Si una captura trae nombres, teléfonos o ventas reales, avisa y pide otra con datos de prueba.

## 2. El guion

Dura de 30 a 45 s si no dicen otra cosa; 20 s si hay poco material. Horizontal para una página o una reunión, vertical para redes.

| Parte | Tiempo | Qué pasa |
|---|---|---|
| El símbolo nace | 10 % | Guías, trazo, relleno. La pantalla empieza limpia |
| La marca | 15 % | Nombre, lo que hace en una frase y sus colores |
| El problema | 10 % | Una frase, casi quieta. Es el silencio del video |
| La solución | 40 % | De 3 a 5 escenas: el producto resolviendo un problema en cada una |
| En la calle | 15 % | Fotos, usos o pantallas, una por golpe de la música |
| La firma | 10 % | Tres palabras, una por golpe, y el logotipo quieto 2 s con el dato de contacto |

Enseña el guion como tabla: tiempo, qué se ve, qué dice (hasta 6 palabras en pantalla). Elige **una idea visual que salga de la marca** y repítela: si el símbolo son cuadros, todo entra por cuadros; si es una hoja, todo crece.

Casi siempre va sin narrador, con música y letras. Si la persona quiere voz, sirve igual: los cortes esperan a que termine cada frase.

## 3. Construir el logotipo

En escenas `animacion`, con `marca.js`. `render.py` lo pone junto a la página.

```html
<template id="logo"><!-- pega aquí el SVG original, completo --></template>
<svg id="s" viewBox="0 0 1920 1080"></svg>
<script src="marca.js"></script>
<script>
const L = marca.logo(document.getElementById("logo").innerHTML), s = document.getElementById("s");
const E = {
  1: (t, d) => L.construir(t / (d - 0.35), { linea: "#EEE6D8", guia: "#3FA66B", grosor: 5, ...L.en(960, 540, 400) }),
  2: (t) => L.fijo(L.en(470, 540, 250)) + marca.nombre("KAXBE GEN", t, { x: 660, y: 565, px: 150, ancla: "start" }),
};
const n = +(location.hash.slice(1) || 1);
window.dibujar = (t, d, golpes = []) => { s.innerHTML = E[n](t, d, golpes); };
dibujar(1, 3);
</script>
```

| Pieza | Qué hace |
|---|---|
| `L.en(cx, cy, ancho)` | Dónde va el logotipo, por su centro y su ancho real |
| `L.construir(p, {...})` | `p` de 0 a 1: guías, trazo con nodos, relleno y salida de las guías. En 1 es el original exacto. Dale de 3 a 4 s |
| `L.fijo({...})` | El logotipo terminado |
| `marca.nombre(texto, t, {...})` | Texto que sube por detrás de una máscara, palabra por palabra. `y` es la línea base; `colores: {GEN: "#3FA66B"}` pinta una palabra |
| `marca.cortina(t, colores, {W, H})` | Franjas de color que cubren la pantalla |
| `marca.pulso(t, golpes)` | De 1 a 0 después de cada golpe, para que algo lata con la música |

`marca.logo` se detiene y lo dice si el SVG trae texto sin convertir a curvas, una foto adentro o `<use>`. La letra del nombre debe ser la de la marca: pon su archivo en `material/` y cárgalo con `@font-face`.

## 4. Los cortes van con la música

En el plan, `"al_ritmo": true` mide la canción y lleva cada cambio de escena al golpe más cercano. Una escena con voz nunca se corta: espera al golpe siguiente. Por eso la duración final cambia unas décimas.

- Cada escena recibe sus golpes en segundos: `dibujar(t, dur, golpes)` en HTML, y la propiedad `golpes` en Remotion. Úsalos para cambiar de foto o de palabra: `golpes.filter((x) => x <= t).length - 1`.
- `python scripts/ritmo.py musica.mp3` dice la velocidad y dónde caen los golpes fuertes. Pon ahí los dos o tres momentos importantes.
- Si avisa que el golpe casi no se nota, elige otra música o quita `al_ritmo`.
- No todo cae en el golpe: el problema y la firma respiran mejor quietos.

```json
{
  "titulo": "Kaxbe, presentación", "tipo": "marca", "formato": "horizontal", "duracion_objetivo": 30,
  "estilo": {"acento": "#3FA66B", "fondo": "#14191D"},
  "musica": "pulso", "volumen_musica": 0.8, "al_ritmo": true,
  "escenas": [
    {"animacion": "escenas.html#1", "duracion": 4, "visual": "El símbolo se construye"},
    {"animacion": "escenas.html#2", "duracion": 2.5, "visual": "Nombre y lo que hace"}
  ]
}
```

Carpeta: `videos/marcas/<marca>/`, con `material/` para lo que te pasen. Sin voz, sube `volumen_musica` a 0.8.

## 5. Tres vistos buenos, en este orden

1. **El guion**, con los datos que saldrán en pantalla.
2. **La hoja de escenas**, antes de generar el video:
   ```bash
   python scripts/render.py plan.json --hoja hoja.png
   ```
   Trae una imagen de cada escena con su número, su tiempo y lo que pongas en `visual`. No gasta voz. Ábrela, corrige lo que se vea mal y enséñala: "¿Cambio algo antes de hacer el video?".
3. **El video**. Si pide un cambio, toca solo esa escena y guarda la versión anterior.

Si la persona pidió el video terminado sin parar, enseña la hoja y sigue; pero espera su confirmación si redibujaste el logotipo o falta el dato de contacto.

## 6. Antes de entregar

- El logotipo final es idéntico al original: forma, color y proporción.
- Cada frase queda quieta al menos 1 s después de aparecer.
- Los textos se leen en un teléfono y ningún dato es inventado.
- El último cuadro sirve como imagen fija: logotipo, nombre y contacto.

Tú no oyes la música: di que los cortes van medidos y pide que lo vea con sonido.
