---
name: kaxbe-gen
description: Crea videos con guion, personaje, voz, animación, subtítulos y música, y entrega el MP4. Úsala siempre que pidan un video, reel, short o TikTok, una historia animada, una historia a partir de una sola frase o premisa absurda ("en este pueblo vivimos encima de un perro", "imagínate que…"), ráfagas de historias absurdas, una serie por partes donde el público elige A o B, historias de un tema (terror, historia, ¿qué pasaría si?), un anuncio o comercial de un producto, negocio o promoción, la presentación de una marca o la animación de un logotipo, un personaje para videos, animación 3D, ganchos o prompts para Kling, Veo o Runway. Úsala también para convertir un manual, PDF o documentación de un sistema en videos didácticos o tutoriales, aunque solo pidan "explicar el sistema en videos". No es para editar grabaciones largas ni para hacer diapositivas.
---

# kaxbe-gen

Generador de videos de Kaxbe. Convierte una idea o un manual en videos terminados. La persona describe lo que quiere; tú haces lo técnico sin pedirle que instale, configure ni elija herramientas. El orden importa: primero el guion, después las imágenes y al final el render. Corregir una frase cuesta segundos; rehacer clips cuesta créditos.

## 0. Pregunta antes de empezar

**Si es una historia y ya trae una premisa**, aunque sea una frase ("en este pueblo vivimos encima de un perro"), no uses las preguntas de abajo. Lee `references/premisa.md`: pregunta máximo tres cosas (quién la protagoniza, el acento de la voz, un video o por partes) y solo las que falten, elige tú lo demás y hazla hasta el final. Si pide ideas o no trae ninguna, esa misma guía dice cómo proponerlas.

En los demás casos:

Quien usa esta skill puede no saber qué hace falta para un video. Pregúntalo tú, **una sola vez y en un solo mensaje**, con opciones para responder rápido ("1 vertical, 2 un minuto, 3 no tengo"). Si hay una herramienta para preguntar con botones, úsala.

- Salta lo que ya dijo o lo que esté en `perfil.md`.
- Máximo cinco preguntas (siete en un anuncio o una marca), cada una con una opción recomendada.
- Si responde "tú decide" o pide una sorpresa, usa lo recomendado, dilo en una línea y sigue.

**Siempre**
1. ¿Dónde se va a ver? **Vertical** (TikTok, Reels, Shorts), **horizontal** (computadora, YouTube, capacitación) o los dos. Decídelo antes de dibujar: "los dos" obliga a acomodar cada escena dos veces. En ese caso `plan.json` y `video.mp4` son los verticales, y `plan-horizontal.json` y `video-horizontal.mp4` van al lado.
2. ¿Cuánto debe durar? "Lo que necesite la historia" es una respuesta válida y la recomendada.
3. ¿Tienes una carpeta, enlaces o archivos con ejemplos, personajes, logotipos o videos que te gusten? Es opcional.
4. **¿Cómo quieres que se vea y se mueva?** Ofrece solo los estilos que le van a su video, con la recomendada primero:
   - *Dibujo animado con personaje* (recomendado en historias)
   - *Personaje dibujado dentro de un mundo en 3D*, con cámara que se mueve: el más vistoso y el que más tarda
   - *Muñecos en 3D*: personajes y animales completos que corren, lloran y se abrazan, con lugares en 3D (recomendado en historias de humor con narrador). También tarda
   - *Muñecos de tela, de noche*: ropa tejida, madera y ladrillo con luz de lámpara (recomendado en suspenso y terror)
   - *Hecho a mano*. En historias: tinta china, acuarela, manga, teatro de sombras o papel recortado. En didácticos: pizarra con tiza o libreta con plumón. Ofrece los dos que mejor vayan con el tema, no los siete
   - *Producto u objeto en 3D, girando con luz de comercial*
   - *Letras y formas en movimiento*
   - *Diagramas y gráficas que se explican solos* (recomendado para conceptos, procesos y números)
   - *Mapa animado*, si la historia pasa en un lugar real
   - *Realista*, con clips de su generador de video

   En la misma pregunta pide el ánimo: juguetón, enérgico, elegante o serio. Recomienda uno según el tema.

Pregunta por el resultado, nunca por el nombre de la herramienta. `references/animacion.md` dice con qué se hace cada estilo.

**Si es una historia**, suma una sola, la que más falte:
- ¿Ya tienes idea y personaje, o te propongo tres? Si hay personajes guardados, ofrécelos por su nombre
- En una serie: ¿empezamos una o seguimos otra? Si sigue, ¿ganó A o B?

**Si es un manual**, suma una sola:
- ¿Quién lo va a ver y qué tiene que poder hacer primero?

**Si es un anuncio**, suma las de `references/anuncio.md`: qué ofrece, para quién, qué debe hacer quien lo vea y con qué material cuentas. Une la del material con la 3.

**Si es la presentación de una marca**, suma las de `references/marca.md`: qué hace y para quién, qué problemas resuelve, con qué dato cierra, y su logotipo en SVG, colores y capturas.

En un anuncio o una marca no supongas precio, vigencia ni contacto, aunque diga "tú decide": son datos suyos. No preguntes por voz, música, colores ni cantidad de escenas: elige y enséñalo.

### Ejemplos y respuestas guardadas

Si hay ejemplos, ponlos en la carpeta `ejemplos/` de la serie, o pide acceso a la carpeta donde están. Abre de 3 a 5, los más parecidos a lo que piden, y resume en dos líneas qué vas a tomar. Si el personaje o el logotipo es suyo, úsalo tal cual. Si lo que gusta es la voz, `scripts/escuchar.py` dice su acento y su tono (`voz.md`). Si es de otra marca o autor, toma el ritmo y la estructura, no el personaje, el texto ni la música.

Guarda en `videos/perfil.md` lo estable: dónde publica, voz, colores, estilo y ánimo. La próxima vez léelo y di "uso lo de siempre: vertical, Puck, dibujo juguetón" en lugar de preguntar.

### Si pregunta qué puede pedir

- "En este pueblo vivimos encima de un perro." Con eso basta: tú haces el resto.
- "Dame ideas para historias." Le propones seis frases y escoge.
- "Hazme una historia de terror por partes, que la gente elija A o B."
- "Vives solo y en tu tendedero hay un suéter que no es tuyo. De terror y por partes."
- "Dame cinco ráfagas absurdas con el mismo personaje."
- "Cuéntame con muñecos en 3D la vez que se fue el internet."
- "Este es el manual del sistema de ventas; propón los videos."
- "Haz un anuncio de 20 segundos de mi cafetería, con el vaso girando en 3D."
- "Haz la presentación de mi marca; aquí está mi logotipo."
- "Ganó la A, haz la parte 2."
- "Usa a Chepe y a Toño en una historia nueva."

## 1. Elige el formato

| Piden | Formato | Lee |
|---|---|---|
| Una premisa en una frase: "vivimos encima de…", "imagínate que…", "¿qué pasaría si…?" | `tema`, o `partes` si eligen A o B | `references/premisa.md` |
| Historias cortas sin sentido, humor absurdo, muchas de una vez | `rafaga` | `references/rafagas.md` |
| Parte 1, parte 2, el público decide A o B | `partes` | `references/partes.md` |
| Historias de un tema: terror, historia, ciencia, reflexión | `tema` | `references/tema.md` |
| Explicar un sistema, un manual o un proceso | `didactico` | `references/didactico.md` |
| Vender o dar a conocer un producto, negocio o promoción | `anuncio` | `references/anuncio.md` |
| Presentar una marca, estrenar o animar un logotipo, video de portafolio | `marca` | `references/marca.md` |

Lee solo el archivo del formato elegido. Para los cuatro primeros, que son historias, lee también `references/personaje.md` y **antes que nada `references/historias.md`**: tiene las carpetas de la serie y los pasos del guion. Si el video lleva personajes, de cualquier formato, lee `references/mis-personajes.md`: ahí se guardan con su nombre para repetirlos en otros videos. Las creas y las lees tú; `scripts/serie.py estado` te dice qué paso sigue. Si el pedido no aclara el formato, elige el más probable y dilo en una línea.

Los cuatro primeros buscan entretener y retener. El didáctico busca que alguien pueda hacer algo después de verlo: ahí no uses ganchos exagerados, subtítulos de colores ni música. El anuncio busca una sola acción y no afirma nada que la persona no haya confirmado. La presentación de marca busca que la recuerden: el logotipo se construye y los cortes van con la música.

## 2. Escribe el guion y enséñalo

Escribe el guion completo antes de tocar imágenes. Muéstralo como tabla: escena, segundos, lo que se ve, lo que se oye, texto en pantalla.

La duración la decide la historia o la tarea, no una cifra fija. Si la persona pide una, respétala. Si no, propón una con su motivo, partiendo de esto:

| Formato | Punto de partida |
|---|---|
| Ráfaga | 12 a 30 s |
| Historia de una frase | 60 a 100 s |
| Historia por partes o de un tema | 25 a 50 s; de 1 a 3 min o más si la historia lo pide |
| Didáctico | 60 a 180 s por tarea; divide lo que pase de 6 min |
| Anuncio | 15 a 30 s |
| Marca | 30 a 45 s |

Pon la meta en `duracion_objetivo`. Calcula las palabras así: (segundos menos pausas y escenas sin voz) × 2.5. `--revisar` avisa cuántas sobran o faltan, así que ajusta el guion antes de dibujar. En una historia larga, repite el bloque de desarrollo con un giro cada 20 a 30 s, para que siempre haya una pregunta abierta. Esta es la estructura para unos 30 a 50 s:

| Tiempo | Bloque | Trabajo |
|---|---|---|
| 0 a 3 s | Gancho | Imagen rara, frase de 8 a 12 palabras y texto grande, los tres a la vez. Sin saludos |
| 3 a 10 s | Puente | Dice por qué importa, sin revelar el final |
| 10 s al cierre | Desarrollo | Un hecho nuevo por plano, planos de 2 a 4 s. Cada plano cambia algo |
| Últimos 5 s | Cierre | Paga la promesa y termina en decisión, pregunta o bucle |

Ganchos que sirven: brecha de curiosidad ("Este farol lleva cien años sin apagarse"), regla prohibida ("Solo tiene una regla: nunca mirar abajo"), afirmación que choca, problema directo, empezar en plena acción. Escribe tres y quédate con el que obligue a hacer una pregunta concreta. No prometas algo que el video no entrega: la gente se va y no vuelve.

Revisa el guion leyéndolo en voz alta: frases de menos de 14 palabras, verbos concretos, nada que la imagen ya muestre. Si una escena se puede quitar y la historia se entiende igual, quítala.

Enseña también al personaje con una imagen fija antes de animarlo: cambiarlo después obliga a rehacer todo.

Si la persona pidió el video terminado, elige tú el personaje y el guion, enséñalos y sigue sin esperar. Si es una serie, un manual, un anuncio, una marca o hay clips de pago, espera su visto bueno.

## 3. Haz las escenas

Lee `references/animacion.md`: dice qué opción va con el estilo elegido, cómo lograr que el movimiento tenga peso y qué guía abrir. Después lee `references/escenas.md` y haz cada escena con una de estas:

- **`animacion`**: la dibujas tú en HTML/SVG. No cuesta nada, el personaje sale idéntico siempre y es la opción por defecto para historias.
- **`remotion`**: componente de React, para 3D, muñecos en 3D, personajes 2D en mundo 3D, mapas y letras o formas en movimiento.
- **`manim`**: `archivo.py#Escena`, para diagramas, gráficas y procesos que se construyen paso a paso.
- **`hyperframes`**: carpeta con un bloque de catálogo ya adaptado a la marca, sobre todo en anuncios.
- **`lottie`**: un `.json` descargado de LottieFiles. Con `encuadre: "contener"` queda centrado.
- **`clip`**: video hecho por la persona en Kling, Veo, Runway u otra. Tú entregas los prompts. Para realismo o estilo cinematográfico.
- **`imagen`**: foto, ilustración o captura, con movimiento de cámara y zona resaltada.
- **`tarjeta`**: portada o cierre sobrio, para los didácticos.
- **`comando`**: ventana de terminal, para enseñar comandos.

Una escena sin nada de esto sale como tarjeta de storyboard. Úsalo para aprobar el ritmo antes de gastar créditos.

## 4. Pon la voz

La voz por defecto es **Puck**, de Google Gemini. Lee `references/voz.md`: explica cómo generarla con clave, cómo hacerlo descargando el audio de Google AI Studio y qué usar mientras tanto. Si la historia pide un acento, ahí está cómo elegir la voz.

## 5. Arma el plan y genera

Todo lo de la persona va en `videos/`, y `plan.json` junto a su video. Las rutas del plan son relativas a esa carpeta.

| Qué | Dónde |
|---|---|
| Historia | `videos/<serie>/parte-1/` (`rafaga-1`, `episodio-1`) |
| Anuncio | `videos/anuncios/<marca>-<oferta>/` |
| Marca | `videos/marcas/<marca>/` |
| Didáctico | `videos/didacticos/<sistema>/leccion-1/`, y lo leído del manual en `trabajo/` |
| Personajes que se repiten | `videos/personajes/<nombre>/` |

```json
{
  "titulo": "Foco, parte 1",
  "tipo": "partes",
  "formato": "vertical",
  "duracion_objetivo": 40,
  "estilo": {"acento": "#FFC83D", "fondo": "#0E1B2E"},
  "voz": {"motor": "gemini", "nombre": "Puck", "estilo": "misterioso, ritmo ágil"},
  "musica": "tension",
  "escenas": [
    {"animacion": "../personaje/foco.html#1", "narracion": "Este farol lleva cien años sin apagarse.",
     "texto": "100 AÑOS ENCENDIDO", "sfx": "golpe"},
    {"animacion": "../personaje/foco.html#2", "narracion": "¿Se apaga, o mira abajo?",
     "texto": "COMENTA A o B", "decision": {"a": "Se apaga", "b": "Mira abajo"}, "pausa": 0.8}
  ]
}
```

| Campo | Para qué |
|---|---|
| `formato` | `vertical` (redes), `horizontal` (YouTube, capacitación) o `cuadrado` |
| `duracion_objetivo` | Segundos que debe durar; avisa si el guion se desvía |
| `musica`, `volumen_musica` | `tension`, `juguetona`, `pulso` o un archivo. Baja sola cuando hay voz |
| `al_ritmo` | `true` lleva cada corte al golpe de la música. Sirve en marcas y anuncios sin mucha voz |
| `subtitulos` | Activos en entretenimiento, apagados en didáctico. `"palabra"` pone una a la vez, grande; `"caja"`, chicos y arriba, para suspenso. El .srt sale siempre |
| `titulares` | `etiqueta` (por defecto), `dorado` (letras grandes de oro, para humor) u `oscuro` (suspenso; también cambia las tarjetas de A y B) |
| `narracion`, `texto` | Lo que se oye y el rótulo en pantalla |
| `texto_desde`, `texto_hasta` | Segundos de la escena en que sale y se va el rótulo. Úsalo para no adelantar una sorpresa |
| `sfx`, `volumen_sfx` | `golpe`, `pop`, `whoosh`, `latido` o un archivo |
| `transicion` | Cómo entra la escena: `corte` (por defecto), `fundido`, `deslizar` o `barrido`. Úsala al cambiar de lugar o de tema, no en todas |
| `duracion`, `pausa` | Mínimo de segundos y silencio tras la voz. Sin `duracion`, manda la voz |
| `movimiento` | En imágenes: `acercar`, `alejar`, `izquierda`, `derecha`, `fijo` |
| `encuadre`, `resaltar` | `contener` para capturas; `[x, y, ancho, alto]` de 0 a 1 oscurece el resto |
| `recorte_inicio`, `volumen_clip` | En clips: segundos que se quitan al inicio (0.3) y volumen de su audio |
| `visual`, `prompt_imagen`, `prompt_video` | Descripción para el storyboard y prompts para exportar |
| `estilo_voz` | Cambia el tono de la voz solo en esa escena |

En Mac el comando es `python3`. Si pip se niega a instalar, crea un entorno con `python3 -m venv ~/.cache/kaxbe-gen/venv` y usa su Python.

```bash
pip install pillow
python scripts/render.py videos/foco/parte-1/plan.json --revisar
python scripts/render.py videos/foco/parte-1/plan.json -o videos/foco/parte-1/video.mp4
```

### Quién dibuja: Remotion, sin que nadie lo note

`render.py` usa Remotion para títulos, subtítulos por palabra, cajas A/B, transiciones, capturas y terminal. Se instala solo la primera vez, fuera de la carpeta de la persona. No le hables de esto salvo que pregunte o falle.

- **Tarda**: 4 o 5 segundos por cada segundo de video, más un minuto la primera vez. Da al comando el tiempo máximo y, si el video pasa de un minuto y medio, córrelo en segundo plano. Un mundo en 3D tarda más: `references/mundo3d.md`, `references/munecos.md` y `references/animales.md`.
- **Para probar ritmo y guion**, pon `"motor": "sencillo"`: tarda segundos y se ve más plano. Quítalo para la versión final.
- **Si no se puede instalar**, usa solo el motor sencillo y lo avisa. Entrega igual y dilo en una línea. Las escenas `animacion` necesitan de todos modos Node y un navegador (con Playwright en ese motor), y las `remotion` y `lottie` no salen. Si faltan, el script se detiene y dice qué instalar.
- **Manim y HyperFrames** también se instalan solos, solo si el plan los usa. Si a Manim le falta algo del sistema, el script dice qué comando correr. Si no se puede, haz el diagrama en HTML y avísalo en una línea.
- **Licencia**: Remotion es gratis para personas y empresas de hasta 3 empleados. Si la persona dice que su empresa es más grande, avísale antes de usarlo para trabajo.

`--hoja hoja.png` junta una imagen de cada escena, sin gastar voz ni generar el video. Úsala para que la persona apruebe cómo se ve cuando el video es largo, lleva 3D o es de una marca.

`--prompts prompts.md` exporta los prompts y `--guion guion.txt` la narración para copiar en AI Studio.

Si una clave está mal escrita, el script se detiene y sugiere la correcta.

## 6. Mira el resultado antes de entregarlo

Saca una hoja de cuadros y ábrela como imagen:

```bash
ffmpeg -y -i video.mp4 -vf "fps=24/45,scale=300:-1,tile=8x3" -frames:v 1 hoja.png
```

Cambia 45 por la duración del video en segundos: la hoja tiene 24 cuadros y así llega hasta el final. Si pasa de dos minutos, haz una hoja por tramo.

Comprueba que:
- el primer cuadro se entiende sin sonido;
- los subtítulos no tapan caras ni textos;
- en vertical, la cara y los textos quedan fuera del 20 % inferior y del borde derecho, donde van los botones de la aplicación;
- el personaje es el mismo en todas las escenas;
- la revisión de diseño de `references/animacion.md` pasa completa;
- ningún plano pasa de 6 s sin un cambio (el script lo avisa).

Corrige y vuelve a generar. Las voces se guardan en `voces/`, así que solo se generan otra vez las frases cambiadas.

Entrega el MP4 y una línea con la voz usada. Si es para redes, suma título, descripción corta y comentario fijado; si es didáctico, la guía escrita; si es un anuncio, los textos para publicarlo. Antes de recomendar cómo publicar, lee `references/publicar.md`: YouTube y TikTok tienen reglas para contenido hecho con IA.
