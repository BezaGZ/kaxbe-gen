# Personaje

El actor principal da continuidad al canal: la gente vuelve por él, no por el tema. Se define una vez, se aprueba con una imagen y se reutiliza.

## 1. Defínelo por dentro

La historia sale de una contradicción: **lo que es** choca con **lo que le cuesta**. Un farol que le teme a la oscuridad ya trae episodios. Un farol simpático, no.

| Pregunta | Ejemplo: Foco |
|---|---|
| ¿Quién es, en una frase inesperada? | Un farol de calle que le teme a la oscuridad |
| ¿Qué quiere? | Que nadie se pierda de noche |
| ¿Qué le cuesta? (contradice lo anterior) | Si se apaga, no se atreve a encenderse solo |
| ¿Qué regla nunca rompe? | Nunca mirar abajo. Romperla será un episodio |
| ¿Qué gesto lo delata? | Parpadea dos veces cuando tiene miedo |
| ¿Cómo habla? | Poco y en serio. Frase propia: "Yo aquí sigo" |

Propón tres personajes distintos, uno por línea, y recomienda uno. Si la persona ya tiene el suyo, llena la ficha con él y pregunta solo lo que falte.

## 2. Defínelo por fuera

- **Silueta** que se reconozca en negro y en miniatura.
- **Color dueño**, uno, siempre en la misma prenda.
- **Un detalle único** (bufanda, antena, cicatriz). Más se pierden en el teléfono y cambian entre clips.
- **Tres expresiones**: calma, susto y alegría, con ojos y boca distintos.

Evita parecidos con personajes de marcas, con personas reales y con menores.

## 3. Guarda la ficha

En `personaje/ficha.md`, dentro de la carpeta de la serie. Cuando la persona lo apruebe, guárdalo también en la biblioteca (`mis-personajes.md`) para que pueda salir en otros videos.

`scripts/serie.py crear` deja la plantilla lista. Llena todos los campos y pon `Aprobado: sí` cuando la persona lo acepte.

La descripción fija se copia palabra por palabra en cada prompt. Ejemplo:

> Foco, a short dark green street lamp with a round glowing glass head, big black eyes, thin bent metal arms, wearing an oversized bright orange scarf and heavy brown boots

Cambiar "orange scarf" por "scarf" ya cambia el personaje.

## 4. Apruébalo antes de animar

Enseña una imagen del personaje en calma y con susto. Si lo dibujas en código, haz un plan de una escena de 1 segundo y saca un cuadro.

## 5. Mantenlo igual

**Dibujado en código**: una sola función lo dibuja en todas las escenas. No cambia nunca.

**Con generadores de imagen y video**:
1. Genera cuatro versiones del retrato y elige una.
2. Con esa imagen, pide la hoja de referencia:

```
Character reference sheet of [descripción fija]. Front, three-quarter, side and back view,
one face close-up, three expressions: calm, scared, happy. Empty hands.
Same outfit and colors in every view. Plain light gray background, even lighting. [estilo]. No text.
```

3. Guárdala en la misma carpeta `personaje/` y adjúntala en **cada** imagen, junto con la descripción fija.
4. Los objetos importantes llevan su propia imagen: en las manos del personaje cambian de una vista a otra.
5. Si cambia de ropa, haz otra hoja.
6. Anima siempre desde la imagen aprobada, no desde texto. Si el generador admite imágenes de referencia, sube también la hoja.
7. Si sale distinto en dos intentos, corrige la hoja o la descripción en vez de repetir el clip.

## 6. Reparto

En videos cortos bastan el protagonista y uno o dos más. Cada secundario existe para complicarle la vida al principal:

- **Antagonista o fuerza contraria**: lo opuesto en lo que le cuesta. Puede ser una voz, un lugar o un reloj.
- **Aliado**: sabe algo que el principal ignora.

Dales la ficha corta: quién es, qué quiere, silueta, color y descripción fija. Silueta y color deben ser distintos de los del protagonista; en pantalla, él es el más grande o el más claro. Si es un doble o gemelo, cambia un solo rasgo muy visible, como los ojos o el color.

Con una sola voz, el narrador cuenta lo que dicen los demás. Si un personaje necesita hablar, dale su propio audio en su escena.
