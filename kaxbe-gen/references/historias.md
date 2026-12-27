# Carpetas y pasos de una historia

Tú creas las carpetas y las lees; la persona no arma nada. Lo único que ella pone, si quiere, son archivos en `ejemplos/` y el audio de Puck si lo descarga a mano.

```
videos/
  perfil.md             lo estable: dónde publica, voz, colores
  personajes/           los que se repiten en otros videos (mis-personajes.md)
  foco/                 una carpeta por serie
    ejemplos/           lo que le gusta (opcional)
      referencias.md    lo que aprendiste de cada archivo
    personaje/
      ficha.md          quién es y descripción fija
      foco.html         su dibujo y las escenas, o sus imágenes de referencia
    serie.md            trama, secreto, final, qué pasó y qué ganó
    parte-1/            en ráfagas es rafaga-1, en temas episodio-1
      guion.md
      plan.json
      puck.wav          solo si se descargó a mano
      video.mp4
    parte-2/
```

## Siempre empieza por el estado

```bash
python scripts/serie.py estado videos/foco
```

Dice qué hay hecho y termina con `Sigue: ...`. Haz ese paso y vuelve a consultarlo. Así cualquier conversación continúa donde quedó la anterior. Antes de escribir una parte lee completos `serie.md`, `personaje/ficha.md` y el guion anterior: ahí está lo que no se puede contradecir.

Si no hay serie:

```bash
python scripts/serie.py crear "Foco" --tipo partes --en videos
```

`--tipo` es `partes`, `rafaga` o `tema`. Crea las carpetas en la carpeta de la persona, no en una temporal. Si la sesión no guarda archivos, entrega al final la carpeta en un .zip y pídele que la suba la próxima vez.

## Los pasos

1. **Preguntas y ejemplos.** Haz las preguntas de `SKILL.md`. Lee `ejemplos/` y anota cada archivo por su nombre en `referencias.md`: gancho, ritmo de los planos, tono, colores y qué vas a tomar. De los videos saca cuadros con ffmpeg.
2. **Tres ideas.** Cada una en dos líneas: personaje con su contradicción y la situación. Recomienda una y espera la elección. Con ella llena `ficha.md`; si el nombre de la serie era provisional, déjalo.
3. **Trama.** En `serie.md`: trama, regla del mundo y formato. En `partes`, también el secreto, el final y las decisiones A o B de toda la serie, aunque después cambien. En ráfagas basta la regla del mundo y, en `Trama`, la lista de ideas en una sola línea.
4. **Guion.** En `parte-1/guion.md`, por escenas, siguiendo la estructura de `SKILL.md`. Enséñalo junto con una imagen del personaje. Con el visto bueno pon `Aprobado: sí` en los dos archivos.
5. **Video.** Dibuja las escenas, crea `plan.json` y genera `video.mp4` en la misma carpeta. Desde el plan, el dibujo está en `../personaje/foco.html#1`.
6. **Anota.** Agrega la fila de la parte en `serie.md`: qué pasó, la decisión y `pendiente` en Ganó. Pon en "Hechos que no cambian" todo lo que el público ya vio.

Si pidió el video terminado o dijo "tú decide", no esperes en los pasos 2 y 4: elige, enséñalo y sigue. En ese caso la aprobación la da su pedido.

## "Ganó la A, haz la parte 2"

1. Escribe `A` en la columna Ganó de la parte 1.
2. `python scripts/serie.py nueva videos/foco` crea `parte-2/`. Se detiene si falta el video anterior o el resultado.
3. Vuelve al paso 4. Las escenas nuevas se agregan al mismo HTML del personaje con números que sigan (`#9`, `#10`), sin cambiar las anteriores.

Si solo dice "haz la parte 2", pregunta cuál ganó. No lo inventes.

En la última parte deja la decisión en `-`: así el estado sabe que la serie terminó.
