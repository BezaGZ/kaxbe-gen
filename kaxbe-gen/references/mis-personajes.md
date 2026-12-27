# Mis personajes

Biblioteca con los personajes de la persona, para usarlos por su nombre en cualquier video: serie, ráfaga, anuncio o video suelto. Es de ella: nunca va dentro de la skill.

```
videos/
  personajes/
    chepe/
      ficha.md         quién es, qué quiere, su gesto, su voz
      muneco.json      su aspecto, si es un muñeco en 3D (animal.json si es un animal)
      foto.png         tres expresiones, para reconocerlo
      anteriores/      versiones de antes de un cambio
    foco/
      ficha.md
      foco.js          su dibujo, si es dibujado
```

La carpeta `personaje/` de una serie es otra cosa: ahí están las escenas y la ficha de esa historia. Aquí queda lo que se repite entre videos.

## Al empezar un video con personajes

```bash
python scripts/personajes.py lista
```

Córrelo desde la carpeta que contiene `videos/`, o indica la biblioteca con `--en ruta/personajes`. Si hay personajes que sirvan, ofrécelos por su nombre. Si piden "usa a Chepe", lee su `ficha.md` y no le cambies el aspecto ni la personalidad. En claude.ai cada chat empieza vacío: si nombra a alguien que no está, pide su `personajes.zip` y tráelo con `importar`.

## Guardar

Cuando la persona apruebe a un personaje, guárdalo sin que lo pida y díselo en una línea.

```bash
python scripts/personajes.py guardar "Chepe" --quien "Hermano mayor, dramático y sin paciencia" \
  --muneco '{"piel": "#dc9a68", "pelo": "tupe", "bigote": true, "ropa": {"tipo": "pijama", "color": "#3f86dd"}}'
python scripts/personajes.py foto Chepe
```

Un animal en 3D: `guardar "Pancho" --animal '{"tipo": "pato", "alto": 0.7}' --quien "Pato que escarba donde no debe"`.

El aspecto usa las propiedades de `Muneco` (`munecos.md`) o de `Animal` (`animales.md`); lo que hace en cada escena no se guarda. Para uno dibujado, pon su función en un archivo propio y usa `--dibujo foco.js`. Después llena lo que falte en `ficha.md` y enseña la foto.

Si ya existe, el script se detiene. Pregunta si quiere cambiarlo o si es otro personaje: con `--cambiar` se cambia para los videos nuevos, la versión anterior queda en `anteriores/` y los MP4 ya hechos no se tocan. Avísale que si vuelve a generar un video viejo, saldrá con el aspecto nuevo.

## Usar

**Muñeco o animal en 3D**: se importa con su nombre y `render.py` lo busca solo, subiendo desde la carpeta del plan.

```tsx
import { Cuarto, Mundo } from "../mundo3d";
import { Chepe, Tono } from "../personajes";
// ...
<Chepe en={[0, 0, 0]} gestos={[{ t: 0, hace: "saludar", cara: "feliz" }]} />
<Tono en={[1, 0, 0]} ropa={{ color: "#38a07a" }} />   // cambia solo eso y solo aquí
```

`../personajes` se escribe así siempre. "Toño" se guarda como `tono` y se importa `Tono`; "Doña Chona" es `DonaChona`.

**Dibujado**: `python scripts/personajes.py traer Foco --a videos/otra/personaje` copia su dibujo a la carpeta de las escenas.

## Que no se pierda

Al terminar, en claude.ai o en cualquier sesión que no guarde archivos, entrega también `personajes.zip` y di que lo suba la próxima vez:

```bash
python scripts/personajes.py exportar personajes.zip
python scripts/personajes.py importar personajes.zip
```

`importar` no toca a los que ya estaban.
