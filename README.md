<p align="center"><img src="docs/img/portada-es.gif" alt="Kaxbe Gen: un Claude dibuja en una pizarra con un lápiz y otro lo graba con una cámara" width="100%"></p>

<p align="center"><b>Español</b> · <a href="README.en.md">English</a></p>

---

**kaxbe-gen** es una skill para Claude. Le cuentas una idea o le das un manual y te entrega el video terminado: guion, personaje, voz, animación, subtítulos y música.

No tienes que saber editar ni instalar programas de video. Tú escribes en el chat y la skill pregunta lo que le falta.

## Qué puedes hacer

| Quieres | Escribe algo así |
|---|---|
| **Una historia con una sola frase** | "En este pueblo vivimos encima de un perro." |
| **Ráfagas absurdas** | "Dame cinco ráfagas absurdas con el mismo personaje." |
| **Historia por partes, con A o B** | "Hazme una historia de terror por partes, que la gente elija A o B." |
| **Historia de un tema** | "Cuéntame en un minuto qué pasaría si la Luna desapareciera." |
| **Videos de un sistema** | "Este es el manual del sistema de ventas; propón los videos." |
| **Anuncios** | "Haz un anuncio de 20 segundos de mi cafetería, con el vaso girando en 3D." |
| **Presentación de marca** | "Haz la presentación de mi marca; aquí está mi logotipo." |
| **Terror con muñecos de tela** | "Vives solo y en tu tendedero hay un suéter que no es tuyo. De terror y por partes." |
| **Historia con muñecos en 3D** | "Cuéntame con muñecos en 3D la vez que se fue el internet." |
| **Repetir a tus personajes** | "Usa a Chepe y a Toño en una historia nueva." |
| **Un estilo en especial** | "Hazme una leyenda en tinta china", "Ponla en un mundo 3D" o "Explica cómo llueve en una pizarra con tiza." |

## Empieza desde cero

### 1. Descarga la skill

Abre [`kaxbe-gen.skill`](kaxbe-gen.skill) en este repositorio y toca el botón de descarga.

### 2. Súbela a Claude

1. En [claude.ai](https://claude.ai), entra a **Settings > Capabilities** y activa **Code execution and file creation**.
2. En la barra lateral abre **Plugins** y elige **Add > Upload plugin**.
3. Sube `kaxbe-gen.skill`. Si solo acepta `.zip`, cámbiale la terminación a `.zip`: es el mismo archivo.

Si tu barra lateral dice **Customize**, el camino es **Customize > Skills > + > Create skill > Upload a skill**.

<details>
<summary>Si usas Claude Code en tu computadora</summary>

```bash
git clone https://github.com/BezaGZ/kaxbe-gen.git
mkdir -p ~/.claude/skills
cp -r kaxbe-gen/kaxbe-gen ~/.claude/skills/
```

Necesitas [Python](https://www.python.org/downloads/), [Node.js](https://nodejs.org) y [FFmpeg](https://ffmpeg.org/download.html). En Mac con Homebrew: `brew install python node ffmpeg`.

</details>

### 3. Pide tu primer video

Abre un chat nuevo y escribe:

> Usa kaxbe-gen. Hazme una historia por partes de un farol que le teme a la oscuridad.

### 4. Contesta sus preguntas

Llegan juntas, en un solo mensaje, y puedes responder "tú decide". Si ya diste la idea de una historia en una frase, son [tres como máximo](#di-una-frase-y-sale-la-historia); si no:

- ¿Vertical para redes, horizontal para computadora, o los dos?
- ¿Cuánto debe durar? Puede ser lo que la historia necesite.
- ¿Tienes una carpeta con ejemplos, personajes o logotipos?
- ¿Cómo quieres que se vea y se mueva? Dibujo animado, muñecos en 3D, muñecos de tela, personaje en un mundo 3D, hecho a mano (tinta, acuarela, manga, sombras, papel recortado, pizarra o libreta), objeto en 3D, letras en movimiento, diagramas, mapa o realista; y con qué ánimo: juguetón, enérgico, elegante o serio.
- Lo que falte según el caso: si ya tienes personaje, quién verá el tutorial o, en un anuncio, qué ofreces, para quién y qué debe hacer quien lo vea. Para una marca, lo que dice [Presenta tu marca](#presenta-tu-marca).

### 5. Aprueba el guion

Te enseña el guion y el personaje antes de animar. Es el mejor momento para cambiar algo, porque corregir una frase tarda segundos.

### 6. Recibe el video y sigue la historia

Te entrega el video y sus subtítulos. Publica, espera los votos y vuelve con:

> Ganó la A, haz la parte 2.

La skill relee su carpeta y continúa con el mismo personaje y los mismos hechos. En claude.ai, si abres un chat nuevo, sube antes el `.zip` de la historia que te entregó; en Claude Code la carpeta sigue en tu equipo.

## Presenta tu marca

Un video de 30 a 45 segundos en el que tu logotipo se dibuja con líneas y guías, y luego salen tu nombre, tus colores y lo que haces. Las escenas cambian con el golpe de la música.

<p align="center"><a href="docs/video/marca-es.mp4"><img src="docs/img/marca-es.gif" alt="Presentación de Kaxbe Gen: el logotipo se dibuja con guías, salen el nombre, los colores, los estilos y el cierre" width="100%"></a><br><sub>Hecho con la skill. Tócalo para verlo con sonido.</sub></p>

**1. Junta esto en una carpeta:**

- Tu logotipo en SVG. Si no lo tienes, pídeselo a quien lo diseñó; una foto o un PNG solo sirve si el dibujo es sencillo.
- Los códigos de tus colores y el archivo de tu letra, si los tienes.
- Capturas de tu sistema con datos de prueba, o fotos de tu producto.
- Una canción que tengas permiso de usar. Si no tienes, la skill trae una.

**2. Escribe:**

> Usa kaxbe-gen. Haz la presentación de mi marca. Se llama ___, hace ___ para ___ y resuelve ___. Al final pon ___. Aquí está mi logotipo y mi material.

**3. Aprueba el guion.** Revisa que el nombre, los datos y las frases estén bien.

**4. Aprueba la hoja de escenas.** Es una sola imagen con una foto de cada escena. Pide aquí los cambios, antes de que se haga el video.

**5. Recibe el video.** Míralo con sonido. Si algo no te gusta, di el número de la escena: "en la 4, cambia la frase".

## Di una frase y sale la historia

No tienes que saber la trama. Di la idea en una línea y la skill inventa el mundo, los personajes, el secreto y el final.

<p align="center"><img src="docs/img/premisa.jpg" alt="Un pueblo construido sobre un perro gigante dormido en el mar, sus vecinos, un pato que escarba y una placa que dice Firulais" width="100%"></p>

**1. Escribe:**

> Usa kaxbe-gen. En este pueblo vivimos encima de un perro.

**2. Contesta lo que falte.** Son tres preguntas como máximo, y puedes decir "tú decide":

- ¿Quién la protagoniza? Uno de tus personajes, uno que describas o uno que te proponga.
- ¿Qué acento lleva la voz? Neutro, de tu país, boricua, mexicano, argentino o de España.
- ¿Un solo video o por partes, con la gente eligiendo A o B?

Si tu frase ya lo dice, no pregunta. Por ejemplo: "Con Chepe, voz de boricua y por partes: el dueño de mi casa es un pato".

**3. Aprueba el guion y las imágenes de las escenas**, o pide cambios.

**4. Recibe el video** y dos ideas para la parte 2.

**¿No tienes idea?** Escribe "Usa kaxbe-gen. Dame ideas para historias" y escoge una de las seis que te propone.

Frases que funcionan: "vivimos dentro de…", "imagínate que llegas a tu casa y hay…", "¿qué pasaría si…?", "tu hermano toca la puerta, pero está en el sofá".

## Cuenta una historia con muñecos en 3D

Personajes completos que hablan, corren, se asustan, lloran y se abrazan, con título dorado y una palabra de subtítulo a la vez. Van bien con anécdotas y humor.

<p align="center"><img src="docs/img/munecos.jpg" alt="Ocho muñecos en 3D: uno saluda, otro se asusta, otro llora, otro corre y otro celebra" width="100%"></p>

También hay animales: perro, gato, pato, gallina y rana, del tamaño de una mascota o de un pueblo entero.

<p align="center"><img src="docs/img/animales.jpg" alt="Una gallina, un perro, un gato, un pato y una rana en 3D frente a tres casas" width="100%"></p>

El lugar lo describes tú. Estos son algunos ejemplos:

<p align="center"><img src="docs/img/mundos-es.jpg" alt="Seis lugares en 3D: un pueblo encima de un perro, un parque al atardecer, un cuarto de noche, un patio de terror, una calle dibujada a tinta y un barrio con animales" width="100%"></p>

**1. Escribe:**

> Usa kaxbe-gen. Hazme una historia de humor con muñecos en 3D, vertical, de 30 segundos. Trata de ___. Los personajes son ___ y ___.

**2. Di cómo son.** Por ejemplo: "Chepe, bigote, copete alto y pijama azul". Si no los describes, la skill los propone.

**3. Aprueba el guion y la hoja de escenas.** Cambia ahí la ropa, el pelo, las caras o el lugar.

**4. Espera el video.** En claude.ai, un video de 30 segundos tarda unos 15 minutos.

## Haz una de terror con muñecos de tela

Muñecos con ropa tejida, en lugares de ladrillo y madera, de noche y con luz de lámpara. Un objeto de todos los días empieza a fallar, cada vez más cerca, y al final la gente vota A o B.

<p align="center"><img src="docs/img/terror.jpg" alt="Un suéter rojo en un tendedero, en un bote de basura y sentado en una silla a las tres de la mañana; un muñeco de tela asustado y las opciones A y B" width="100%"></p>

**1. Escribe:**

> Usa kaxbe-gen. De terror y por partes: vives solo y en tu tendedero hay un suéter que no es tuyo.

**2. Publica la parte 1** y espera los votos.

**3. Escribe:** "Ganó la A, haz la parte 2". La historia sigue desde ahí.

## Repite a tus personajes

Cuando apruebas un personaje, la skill lo guarda con su nombre, su aspecto y su forma de ser. Para que vuelva a salir igual, en cualquier video, basta con nombrarlo:

> Usa kaxbe-gen. Haz una historia nueva con Chepe y Toño: van a su primera entrevista de trabajo.

- **Para ver quiénes hay:** "¿Qué personajes tengo guardados?"
- **Para cambiar a uno:** "Ponle lentes a Chepe". Los videos ya hechos no cambian y la versión anterior se conserva.
- **En claude.ai:** cada chat empieza vacío. Guarda el `personajes.zip` que te entrega y súbelo en el chat nuevo.
- **En Claude Code:** se quedan en `videos/personajes/`, en tu computadora.

## La voz Puck de Google

La skill usa **Puck**. Hay dos formas de tenerla:

- **Automática, en Claude Code:** crea una clave en [aistudio.google.com](https://aistudio.google.com) y guárdala en tu equipo como variable de entorno `GEMINI_API_KEY`. **No pegues la clave en el chat ni en un archivo de este repositorio.**
- **A mano, sin clave:** la skill te da el texto, lo generas con Puck en AI Studio y le subes el audio. Ella lo reparte entre las escenas.

Si quieres otro acento, dilo: la skill busca una voz de Google de esa región. Si no hay, te ofrece la más cercana.

**¿Te gusta la voz de un video?** Sube el archivo y escribe "quiero una voz como esta". Con la clave de Google, Gemini la escucha y dice el acento, el tono y el ritmo, y la skill busca una parecida. El acento es una estimación: confírmalo de oído.

Mientras no tengas Puck, usa una voz provisional y te lo avisa.

En el nivel gratuito, Google puede usar lo que envías para mejorar sus productos. Tenlo en cuenta con manuales internos.

## Cómo decide la animación

Tú eliges cómo quieres que se vea y la skill escoge con qué hacerlo. Lo que haga falta se instala solo la primera vez.

<p align="center"><img src="docs/img/estilos-es.jpg" alt="Ejemplos de los estilos: mundo 3D, tinta china, acuarela, manga, sombras, papel recortado, pizarra y libreta" width="100%"></p>

| Si eliges | Usa | Qué aporta |
|---|---|---|
| Dibujo animado | [GSAP](https://github.com/greensock/gsap-skills) y [LottieFiles](https://github.com/LottieFiles/motion-design-skill) | GSAP mueve al personaje con impulso, peso y rebote. LottieFiles le enseña a Claude cuánto dura cada movimiento y cuándo frena |
| Personaje en un mundo 3D | [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) y Three.js | Personajes dibujados dentro de un escenario con cámara que se mueve, línea de tinta, sombras y fondo desenfocado. Es el que más tarda |
| Muñecos en 3D | Three.js y un muñeco propio | Personajes completos con manos, ojos, boca y ropa, que hablan, corren, lloran y se abrazan. También perros, gatos, patos, gallinas y ranas, del tamaño de una mascota o de un pueblo |
| Hecho a mano | Filtros propios | Tinta china, acuarela, manga, teatro de sombras, papel recortado, pizarra y libreta. El mismo dibujo, con otro material |
| Objeto en 3D | [Three.js](https://github.com/CloudAI-X/threejs-skills) | Productos y objetos que giran, con luz y sombras |
| Letras y formas, o un mapa | [Remotion](https://github.com/remotion-dev/skills) y GSAP | Texto animado y mapas. Remotion además arma todos los videos |
| Diagramas y gráficas | [Manim](https://github.com/adithya-s-k/manim_skill) | Procesos, gráficas y conceptos que se construyen paso a paso |
| Bloques para anuncios | [HyperFrames](https://github.com/heygen-com/hyperframes) | Un catálogo de unos 450 bloques: cierres con logotipo, contadores, gráficas |
| Cualquiera | [Impeccable](https://github.com/pbakaus/impeccable) | Una revisión final para que no parezca plantilla |

También puedes darle un archivo `.json` de [LottieFiles](https://lottiefiles.com) y lo pone en una escena.

En tu computadora, Manim y HyperFrames piden algo más, solo si los usas: Manim necesita `brew install cairo pkg-config` en Mac, y HyperFrames necesita Node.js 22.19 o más nuevo.

## Cómo está armada

<p align="center"><img src="docs/img/estructura-es.png" alt="Tú lo pides, SKILL.md pregunta y escribe el guion, abre la guía que toca, usa los scripts y te entrega el video" width="100%"></p>

```text
kaxbe-gen/              repositorio
├── kaxbe-gen.skill     lo que subes a Claude
├── empaquetar.sh       revisa la skill y arma el archivo anterior
├── LICENSE             permiso de uso (MIT)
├── kaxbe-gen/          la skill, por dentro
│   ├── SKILL.md        las instrucciones principales
│   ├── references/     una guía por tema; se abre solo la necesaria
│   │   └── skills/     guías de GSAP, LottieFiles, Three.js y Manim, con su licencia
│   ├── scripts/        crean carpetas, leen manuales y arman el video
│   └── assets/         plantilla de Remotion, mundo 3D, estilos, marca y gestos
└── docs/               imágenes y video de esta página
```

Al empezar una historia, la skill crea y lee estas carpetas por ti:

```text
videos/personajes/      los que puedes repetir en cualquier video
videos/foco/
├── ejemplos/           pon aquí lo que te gusta
├── personaje/          su ficha y su dibujo
├── serie.md            la trama, qué ganó y lo que no puede cambiar
├── parte-1/            guion, voces y video
└── parte-2/
```

## Preguntas frecuentes

**¿Cuánto tarda?** Armar un video de 30 segundos toma unos dos minutos, además del tiempo de escribir y dibujar. La primera vez suma la instalación. Un mundo en 3D tarda bastante más: en claude.ai, sin tarjeta gráfica, cuenta cerca de un minuto por cada segundo de video.

**¿Qué es Remotion y tengo que aprenderlo?** Es el motor que anima los textos, las cajas A y B y las transiciones. La skill lo instala y lo usa sola. Si no puede instalarlo, por ejemplo porque Claude no tiene permiso de red, usa un motor más sencillo y te avisa. Los dibujos animados sí necesitan Node.js.

**¿Puede inventar datos en un anuncio?** No debe. Usa solo los precios, fechas y reseñas que tú le des, y te los enseña para que los confirmes antes del video final.

**¿Tiene costo?** Las animaciones no gastan créditos de video. GSAP, Three.js, Manim y HyperFrames son gratis. Remotion es gratis para personas y empresas de hasta 3 empleados; con más, necesitas [su licencia](https://www.remotion.dev/docs/license). Los clips realistas de Kling, Veo o Runway se pagan aparte y son opcionales.

**¿Cómo la actualizo?** Descarga el archivo nuevo, borra la versión anterior en Claude y sube la nueva.

**¿Puedo usarla y cambiarla?** Sí, con la [licencia MIT](LICENSE): úsala, modifícala y compártela conservando el aviso de Kaxbe. Las partes de otros autores tienen su propia licencia, anotada en [ORIGEN.md](kaxbe-gen/references/skills/ORIGEN.md).

**¿Puedo publicar estos videos?** Sí, pero YouTube y TikTok piden avisar en algunos casos que se usó IA. La skill te dice qué marcar.

---

<p align="center"><sub>Hecho por Kaxbe</sub></p>
