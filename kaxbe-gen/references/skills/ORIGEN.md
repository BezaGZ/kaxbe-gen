# De dónde vienen estas guías

Copias de skills públicas, cada una con su licencia en su carpeta. Son material de consulta: si algo choca con `SKILL.md` o `animacion.md`, mandan esos dos.

| Carpeta | Origen | Versión copiada | Licencia | Qué se cambió |
|---|---|---|---|---|
| `gsap/` | github.com/greensock/gsap-skills | aed9cfd | MIT | Solo core, timeline y plugins; archivos renombrados |
| `lottiefiles/` | github.com/LottieFiles/motion-design-skill | d77a9fc | MIT | Sin la parte de Creator MCP; `SKILL.md` renombrado |
| `threejs/` | github.com/CloudAI-X/threejs-skills | 9dd1234 | MIT | Ocho de sus 18 guías; archivos renombrados |
| `manim/` | github.com/adithya-s-k/manim_skill | cef0450 | MIT | Solo Manim Community, sin ejemplos ni configuración |

También hay código adaptado dentro del motor:

| Carpeta | Origen | Versión copiada | Licencia | Qué se cambió |
|---|---|---|---|---|
| `assets/remotion/src/mundo3d/` | github.com/mromidev/claude-animated-shorts | e3b817b | MIT, en `LICENCIA` | `tinta`, `lente`, `color`, `pintura` y `gente` vienen de ahí, con ajustes para horizontal y equipos sin tarjeta gráfica; `luz` está adaptado con noche, interior y lámparas. `index`, `camara`, `piezas`, `muneco`, `animales` y `utileria` son propios. No se copiaron sus cuadros de referencia ni su historia |

No se copian, pero se usan:

- **Remotion** (github.com/remotion-dev/skills): sus guías se bajan del instalador oficial la primera vez.
- **HyperFrames** (github.com/heygen-com/hyperframes, Apache 2.0): `hyperframes.md` es una guía propia.
- **Impeccable** (github.com/pbakaus/impeccable, Apache 2.0): la revisión de diseño de `animacion.md` es un resumen propio, adaptado a video.
- **Lemo Opuscar** (github.com/lemomo-ai/lemo-opuscar): solo sirvió para decidir qué estilos ofrecer. Sus guías son CC BY-NC 4.0, que no permite uso comercial, así que no se copió ninguna: `estilos.md` y `assets/estilos.js` son propios.

Los programas (GSAP, Three.js, Remotion, Manim, HyperFrames) no vienen en este repositorio: se instalan en el equipo la primera vez que hacen falta.
