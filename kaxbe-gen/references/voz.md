# Voz

La voz por defecto es **Puck** (alegre y ágil), una de las voces de Google Gemini. Habla español sin configurar nada.

| Uso | Voz | `estilo` sugerido |
|---|---|---|
| Ráfagas | Puck | "muy serio, como noticiero, ritmo rápido" |
| Historias por partes | Puck | "misterioso, en voz baja, ritmo ágil" |
| Terror o reflexión | Algenib (grave) | "grave y pausado" |
| Didáctico y proyectos | Puck, o Charon si la quieren más formal | "profesional, claro y cercano, ritmo tranquilo" |

Usa la misma voz en toda la serie: es parte del personaje.

## Acento

Si la historia pide un acento (boricua, mexicano, argentino, de España), van dos cosas juntas: **la voz** y **las palabras**. Google recomienda elegir una voz de esa región en vez de pedirle el acento a Puck en el estilo, porque así se le va y se le viene.

- **Con clave**: `python scripts/voces.py` enseña qué acentos del español hay hoy, y `python scripts/voces.py "puerto rico"` las voces que lo tienen. Pon la que elijas en `voz.nombre`; el estilo sigue en `voz.estilo`.
- **Sin clave**: en AI Studio la persona busca la voz por acento en la biblioteca. Si no aparece, la puede crear ahí con *Voice design*, describiendo edad, acento y carácter.
- **Si no hay una de ese acento**, dilo y ofrece la más cercana. No la presentes como boricua si no lo es.

Escribe la narración con palabras de ese lugar, pocas y naturales. Haz primero una sola frase de prueba y que la persona la oiga antes de generar todo. Guarda la voz elegida en `perfil.md` y en la ficha del personaje.

## Copiar el tipo de voz de un ejemplo

Tú no oyes audio; Gemini sí. Con la clave, y con el archivo del video que trajo la persona:

`python scripts/escuchar.py ejemplo.mp4`

Da el acento más probable con su seguridad, edad, tono, ritmo, música, efectos, transcripción y una línea lista para `voz.estilo`. Luego busca la voz con `voces.py`. Sirve también para revisar tu propio video antes de entregarlo: `--pregunta "¿Se corta alguna palabra? ¿Suena apagada?"`.

- El acento es una estimación. Si la seguridad es baja o media, dilo y que la persona confirme de oído.
- No da el nombre de la voz ni del programa con que se hizo, y no se usa para saber quién habla ni para clonar a alguien.
- Necesita el archivo, no el enlace. De Instagram o TikTok, pide el video a la persona o una grabación de pantalla con sonido.
- El audio se envía a Google; avísalo si es privado.
- Sin clave: la persona sube el video en AI Studio y pregunta ahí.

## Con clave de Google (automático)

Requiere la variable de entorno `GEMINI_API_KEY`, que se crea en aistudio.google.com. Pide que la guarden en la configuración del entorno. No pidas que la peguen en el chat ni la escribas en `plan.json`.

```json
"voz": {"motor": "gemini", "nombre": "Puck", "estilo": "misterioso, ritmo ágil"}
```

Modelo por defecto: `gemini-3.8-flash-tts` (diciembre de 2026). Si la respuesta dice que el modelo no existe, busca el actual en ai.google.dev/gemini-api/docs/speech-generation y ponlo en `voz.modelo`. Hay nivel gratuito, y Google puede usar ese contenido para mejorar sus productos: con manuales internos, avísalo antes y propón el nivel de pago o Piper.

Pausas y gestos van dentro de la narración entre signos, como `<short pause>` o `<laugh>`. Ojo: también saldrían en los subtítulos, así que úsalos solo sin subtítulos; si no, usa `pausa`.

## Sin clave (descargar de Google AI Studio)

1. Exporta la narración: `python scripts/render.py plan.json --guion guion.txt`.
2. La persona abre aistudio.google.com, entra a la generación de voz, elige una sola voz, **Puck**, y pega el texto.
3. Escribe el estilo en su campo, no dentro del texto, porque el texto se lee tal cual.
4. Presiona **Run** y espera a que termine. El botón de descarga aparece en la barra de audio de abajo; con la vista previa no aparece.
5. Entrega el .wav y ponlo en el plan:

```json
"voz": {"audio_completo": "puck.wav"}
```

El script corta ese audio por escenas usando las pausas y el largo de cada frase, y muestra dónde empieza y termina cada una. Se detiene si a una escena le falta voz. Comprueba que cada frase cae en su escena. Si alguna queda mal, pide un audio por escena y usa `audio` en cada una. El texto leído debe ser idéntico a la narración del plan.

Desde el teléfono este camino es incómodo. Recomienda guardar la clave una vez, desde la computadora, y mientras tanto entrega con voz provisional.

## Mientras no haya voz de Google

No te detengas: genera el video con una voz provisional y dilo al entregar.

- **Piper**, gratis y local, sirve en cualquier equipo: `pip install piper-tts` y una voz de github.com/k2-fsa/sherpa-onnx/releases (etiqueta `tts-models`), por ejemplo `vits-piper-es_MX-claude-high.tar.bz2`. Plan: `{"motor": "piper", "modelo": "es_MX-claude-high.onnx", "velocidad": 1.1}`. Los archivos `.onnx` y `.onnx.json` van juntos.
- **Mac**: `{"motor": "say", "nombre": "Paulina"}`.
- **Sin voz**: `{"motor": "ninguna"}`, con subtítulos a ritmo de lectura.

No clones la voz de una persona real sin su permiso.
