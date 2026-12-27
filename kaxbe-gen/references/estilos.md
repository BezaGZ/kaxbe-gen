# Estilos hechos a mano

Para escenas `animacion` en SVG. `estilos.js` le da al mismo dibujo la apariencia de otro material, así que el personaje no se vuelve a dibujar. Elige **uno por video** y guárdalo en `serie.md`.

| Estilo | Se ve | Va con | Color |
|---|---|---|---|
| `pizarra` | Tiza sobre pizarrón verde | Didácticos y conceptos, paso a paso | Blanco y tres tizas |
| `libreta` | Plumón en hoja de puntos, un marcador amarillo | Didácticos, resúmenes, sistemas | Negro; amarillo solo en el dato clave |
| `tinta` | Tinta china aguada en papel antiguo | Leyendas, misterio, reflexión | Grises y un solo rojo |
| `acuarela` | Manchas suaves con la orilla más oscura | Historias tiernas, naturaleza, recuerdos | Todos, claros |
| `manga` | Blanco y negro con trama de puntos | Acción, humor, ráfagas | Blanco, negro y un color |
| `sombras` | Figuras contra una tela iluminada con vela | Leyendas, terror, "cuentan que..." | Ámbar y siluetas oscuras |
| `recorte` | Papel cortado, con filo blanco y sombra | Historias infantiles, anuncios artesanales | Planos y vivos |

## Uso

```html
<svg id="s" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice"></svg>
<script src="estilos.js"></script>
<script>
const E = estilos("tinta", { W: 1080, H: 1920 }), C = E.colores, s = document.getElementById("s");
window.dibujar = (t, dur) => {
  s.innerHTML = E.defs(t) + E.fondo()
    + E.capa(montes) + E.capa(arbol)     // cada pieza que se mueve aparte, en su propia capa
    + E.figura(personaje(t))             // el protagonista, nítido
    + E.acento(bufanda(t))               // lo único que conserva su color en tinta y manga
    + E.encima();
};
</script>
```

`render.py` pone `estilos.js` junto a la página. Se puede combinar con `gestos.js`.

| Función | Para qué |
|---|---|
| `capa(svg)` | Fondo y objetos |
| `figura(svg)` | Personajes: menos mancha, más contorno |
| `acento(svg)` | Lo que debe mirarse. Uno por escena |
| `trazo(d, t, t0, dur, {color, grueso})` | Una línea que se dibuja sola. Va dentro de `capa` |
| `marcador(x, y, ancho, alto, t, t0)` | Resalta una palabra. Va antes del texto |
| `colores` | `tinta`, `acento`, `segundo`, `tercero`, `fondo` del estilo |

## Que se sienta hecho a mano

- Dibuja todo unos 60 px más allá del cuadro: los bordes irregulares se comen la orilla.
- **Pizarra y libreta**: todo aparece trazándose, en el orden en que lo explicaría un maestro, y lo escrito se queda. El trazo va a la par de la frase que lo nombra. Una idea por pizarrón; para corregir un error, táchalo y escribe lo correcto al lado.
- **Tinta**: deja vacía la mitad del papel. La niebla es papel sin pintar. Lo lejano, más claro; el rojo aparece una sola vez, en lo que importa.
- **Acuarela**: movimientos lentos. Las escenas se cambian con `fundido`.
- **Manga**: corta en seco, usa planos muy cercanos y líneas de velocidad. El negro lleno para el momento fuerte.
- **Sombras**: personajes de perfil, con el ojo y los adornos calados. Se mueven por piezas, con giros en las uniones. Lo que se acerca a la vela crece.
- **Recorte**: cada pieza entra deslizándose y se posa. Los brazos y las patas giran desde un punto fijo, como con un broche.
- Los subtítulos y rótulos los pone `render.py`: no los dibujes.

Las ideas de qué estilos ofrecer salieron de mirar la galería de Lemo Opuscar. Los filtros y estas reglas son propios.
