# HyperFrames: bloques de anuncio ya hechos

Un catálogo de unos 450 bloques animados que se instalan como código y se editan: cierres con logotipo, producto girando, gráficas, contadores, tarjetas de TikTok o Instagram. Sirve cuando un bloque ya hace lo que pide la escena; si hay que rehacerlo casi todo, dibuja la escena tú.

Necesita Node.js 22.19 o más nuevo e internet para bajar los bloques. No pide cuenta de HeyGen: no uses `auth login`, `cloud render` ni avatares sin que la persona lo pida, porque suben material o cuestan.

## Pasos

```bash
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1
npx -y hyperframes@0.10.76 init cierre --skip-skills --non-interactive
cd cierre
npx -y hyperframes@0.10.76 catalog --query "logo reveal" --json     # busca en inglés
npx -y hyperframes@0.10.76 add logo-outro --json                    # lo instala y devuelve cómo montarlo
```

1. Crea un proyecto por escena, dentro de la carpeta del video.
2. Pon en `index.html` el `snippet` que devuelve `add`, con `data-start="0"` y la duración de la escena. Ajusta también `data-width`, `data-height` y `data-duration` del elemento raíz y el tamaño de `html, body`.
3. **Mira la medida del bloque en el catálogo.** Casi todos son horizontales (1920x1080). Para vertical, elige uno de 1080x1920 o un `component`, que se acomoda en tu escena, o vuelve a acomodar el bloque. No lo recortes.
4. Abre `compositions/<nombre>.html` y cambia textos, colores, letra y logotipo por los de la marca. Ningún dato de muestra puede quedar en el video.
5. En el plan: `{"hyperframes": "cierre", "duracion": 4}`. `render.py` lo graba y le suma voz, rótulo y subtítulos.

Bloques útiles para anuncios: `logo-outro`, `logo-sting`, `logo-brand-close`, `product-turntable` (necesita un modelo 3D), `app-showcase`, `number-wheel`, `data-chart`, `instagram-follow`, `tiktok-follow`, `store-badge-lockup`.

La animación va en una línea de tiempo de GSAP en pausa, registrada en `window.__timelines`. Valen las reglas de `animacion.md`.
