#!/usr/bin/env python3
"""Mis personajes: guarda cada personaje con su nombre para usarlo igual en cualquier video.

Uso (la biblioteca es videos/personajes; cámbiala con --en):
  python personajes.py lista
  python personajes.py guardar "Chepe" --muneco '{"pelo": "tupe", "bigote": true, "ropa": {"tipo": "pijama", "color": "#3f86dd"}}' --quien "Hermano mayor, dramático"
  python personajes.py guardar "Foco" --dibujo videos/foco/personaje/foco.js --quien "Farol que le teme a la oscuridad"
  python personajes.py guardar "Pancho" --animal '{"tipo": "pato", "alto": 0.7}' --quien "Pato que escarba donde no debe"
  python personajes.py foto Chepe                 saca foto.png con tres expresiones (muñecos y animales 3D)
  python personajes.py traer Foco --a videos/otro/personaje     copia su dibujo a otro video
  python personajes.py exportar personajes.zip    para subirla en otro chat
  python personajes.py importar personajes.zip

Un personaje que ya existe no se reemplaza, salvo con --cambiar; entonces guarda la versión anterior.
"""
import argparse, json, re, shutil, sys, tempfile, unicodedata, zipfile
from datetime import datetime
from pathlib import Path

PROPS = {"piel", "pelo", "colorPelo", "bigote", "barba", "lentes", "aretes", "ropa", "alto", "cuerpo", "semilla", "acabado", "tejido"}
ROPA = {"tipo", "color", "detalle", "pantalon", "zapatos"}
PELOS = {"corto", "tupe", "rizos", "largo", "mono", "calvo", "gorra"}
TIPOS_ROPA = {"pijama", "camiseta", "camisa", "vestido", "saco"}
PROPS_ANIMAL = {"tipo", "alto", "color", "detalle", "collar", "semilla"}
ANIMALES = {"perro", "gato", "pato", "gallina", "rana", "cubito"}
DIBUJOS = {".js", ".ts", ".tsx", ".html", ".svg", ".png", ".jpg", ".webp"}
FICHA = """# {nombre}

Quién es: {quien}
Quiere:
Le cuesta:
Gesto:
Frase propia:
Voz: Puck
Descripción fija (inglés, 25 a 40 palabras):
"""


def salir(m):
    sys.exit("ERROR: " + m)


def clave(nombre):
    s = unicodedata.normalize("NFKD", nombre).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    if not s:
        salir("el nombre necesita al menos una letra")
    return s


def componente(k):
    """chepe-lopez -> ChepeLopez, el nombre con que se importa en una escena."""
    n = "".join(p.capitalize() for p in k.split("-"))
    return n if n[0].isalpha() else "P" + n


def revisar_muneco(m):
    if not isinstance(m, dict):
        salir("--muneco es un objeto JSON con su aspecto")
    r = m.get("ropa", {})
    mal = sorted(set(m) - PROPS) + (sorted(f"ropa.{k}" for k in set(r) - ROPA) if isinstance(r, dict) else ["ropa"])
    if mal:
        salir(f"no conozco {', '.join(mal)}. Aspecto: {sorted(PROPS)}; ropa: {sorted(ROPA)}")
    if str(m.get("pelo", "corto")) not in PELOS:
        salir(f"pelo debe ser uno de {sorted(PELOS)}")
    if str(r.get("tipo", "camiseta")) not in TIPOS_ROPA:
        salir(f"ropa.tipo debe ser uno de {sorted(TIPOS_ROPA)}")
    if m.get("acabado", "liso") not in ("liso", "tela") or not isinstance(m.get("tejido", {}), dict):
        salir('acabado es "liso" o "tela", y tejido se escribe {"tipo": "punto", "adorno": true}')
    for k, v in [*m.items(), *r.items()]:
        if k in ("piel", "colorPelo", "color", "detalle", "pantalon", "zapatos") and not re.fullmatch(r"#[0-9a-fA-F]{6}", str(v)):
            salir(f"{k} es un color como #3f86dd, no '{v}'")
        if k in ("alto", "cuerpo", "semilla") and (isinstance(v, bool) or not isinstance(v, (int, float)) or v <= 0):
            salir(f"{k} es un número mayor que 0")
        if k in ("bigote", "barba", "lentes", "aretes") and not isinstance(v, bool):
            salir(f"{k} es true o false")


def revisar_animal(m):
    if not isinstance(m, dict) or m.get("tipo") not in ANIMALES:
        salir(f"--animal es un objeto JSON con tipo: {', '.join(sorted(ANIMALES))}")
    if set(m) - PROPS_ANIMAL:
        salir(f"no conozco {', '.join(sorted(set(m) - PROPS_ANIMAL))}. Aspecto: {sorted(PROPS_ANIMAL)}")
    for k, v in m.items():
        if k in ("color", "detalle", "collar") and not re.fullmatch(r"#[0-9a-fA-F]{6}", str(v)):
            salir(f"{k} es un color como #3f86dd, no '{v}'")
        if k in ("alto", "semilla") and (isinstance(v, bool) or not isinstance(v, (int, float)) or v <= 0):
            salir(f"{k} es un número mayor que 0")


def biblioteca(desde):
    """La carpeta personajes/ más cercana, subiendo desde la carpeta de un video. None si no hay."""
    d = Path(desde).resolve()
    for p in (d, *d.parents):
        c = p / "personajes"
        if c.is_dir() and any(c.glob("*/ficha.md")):
            return c
    return None


def modulo(bib):
    """Código de "../personajes": un componente por muñeco o animal guardado. Lo usa motor_remotion.py."""
    sal, nombres = ['import { Animal, type AnimalProps, Muneco, type MunecoProps } from "./mundo3d";', 'type P = Partial<MunecoProps> & Pick<MunecoProps, "en">;'], []
    for f in sorted(bib.glob("*/muneco.json")) if bib else []:
        m = json.loads(f.read_text(encoding="utf-8")); revisar_muneco(m)
        n = componente(f.parent.name); nombres.append(n)
        # La ropa se junta con la guardada: así una escena puede cambiar solo un color.
        sal.append(f"const _{n} = {json.dumps(m, ensure_ascii=False)} as Partial<MunecoProps>;\n"
                   f"export const {n} = (p: P) => <Muneco {{..._{n}}} {{...p}} ropa={{{{ ..._{n}.ropa, ...p.ropa }}}} />;")
    for f in sorted(bib.glob("*/animal.json")) if bib else []:
        m = json.loads(f.read_text(encoding="utf-8")); revisar_animal(m)
        n = componente(f.parent.name); nombres.append(n)
        sal.append(f"const _{n} = {json.dumps(m, ensure_ascii=False)} as Pick<AnimalProps, \"tipo\">;\n"
                   f"export const {n} = (p: Partial<AnimalProps> & Pick<AnimalProps, \"en\">) => <Animal {{..._{n}}} {{...p}} />;")
    return "\n".join(sal) + "\n", nombres


def respaldo(f):
    if f.exists():
        d = f.parent / "anteriores"; d.mkdir(exist_ok=True)
        shutil.copy(f, d / f"{f.stem}-{datetime.now():%Y%m%d-%H%M%S-%f}{f.suffix}")


def cmd_guardar(a, bib):
    if not (a.muneco or a.animal or a.dibujo) or (a.muneco and a.animal):
        salir("di cómo es: --muneco o --animal con su aspecto en JSON, o --dibujo con su archivo")
    d = bib / clave(a.nombre)
    if d.exists() and not a.cambiar:
        salir(f"{a.nombre} ya está guardado en {d}. Para cambiarlo usa --cambiar; para otro personaje, otro nombre")
    m, tipo = None, "muneco" if a.muneco else "animal"
    if a.muneco or a.animal:
        try:
            m = json.loads(a.muneco or a.animal)
        except json.JSONDecodeError as ex:
            salir(f"--{tipo} no es JSON válido: {ex}")
        (revisar_muneco if a.muneco else revisar_animal)(m)
        # Cada uno parpadea y respira a su propio ritmo.
        m.setdefault("semilla", 1 + sum(map(ord, d.name)) % 97)
        otro = d / ("animal.json" if a.muneco else "muneco.json")
        if otro.exists():
            salir(f"{a.nombre} es de otro tipo ({otro.name}). Guarda este con otro nombre")
    arch = [Path(x) for x in a.dibujo or []]
    for f in arch:
        if not f.is_file():
            salir(f"no existe {f}")
        if f.suffix.lower() not in DIBUJOS:
            salir(f"{f.name}: el dibujo debe ser {', '.join(sorted(DIBUJOS))}")
    d.mkdir(parents=True, exist_ok=True)
    if m is not None:
        respaldo(d / f"{tipo}.json")
        (d / f"{tipo}.json").write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for f in arch:
        if f.resolve() != (d / f.name).resolve():
            respaldo(d / f.name); shutil.copy(f, d)
    ficha = d / "ficha.md"
    if not ficha.exists():
        ficha.write_text(FICHA.format(nombre=a.nombre, quien=a.quien or ""), encoding="utf-8")
    elif a.quien:
        respaldo(ficha)
        ficha.write_text(re.sub(r"^Quién es:.*$", lambda _: f"Quién es: {a.quien}", ficha.read_text(encoding="utf-8"), count=1, flags=re.M), encoding="utf-8")
    print("guardado:", d)
    if m is not None:
        print(f'en una escena: import {{ {componente(d.name)} }} from "../personajes";')


def cmd_lista(a, bib):
    hay = sorted(bib.glob("*/ficha.md"))
    if not hay:
        print(f"todavía no hay personajes en {bib}"); return
    for f in hay:
        t, d = f.read_text(encoding="utf-8"), f.parent
        nombre = (re.search(r"^# (.+)$", t, re.M) or [0, d.name])[1]
        quien = (re.search(r"^Quién es:[ \t]*(.*)$", t, re.M) or [0, ""])[1]
        tiene = [f"muñeco <{componente(d.name)}>"] if (d / "muneco.json").exists() else [f"animal <{componente(d.name)}>"] if (d / "animal.json").exists() else []
        tiene += [x.name for x in sorted(d.iterdir()) if x.suffix.lower() in DIBUJOS and x.name != "foto.png"]
        print(f"{nombre}: {quien or 'sin descripción'} ({', '.join(tiene) or 'solo ficha'}{', con foto' if (d / 'foto.png').exists() else ''})")


def buscar(bib, nombre):
    d = bib / clave(nombre)
    if not d.is_dir():
        salir(f"no encuentro a {nombre}. Guardados: {', '.join(p.parent.name for p in sorted(bib.glob('*/ficha.md'))) or 'ninguno'}")
    return d


def cmd_traer(a, bib):
    d, a_ = buscar(bib, a.nombre), Path(a.a)
    fs = [f for f in d.iterdir() if f.suffix.lower() in DIBUJOS and f.name != "foto.png"]
    if not fs:
        salir(f"{a.nombre} es un personaje 3D: no se copia, se importa de \"../personajes\"")
    ya = [f.name for f in fs if (a_ / f.name).exists()]
    if ya:
        salir(f"en {a_} ya existe {', '.join(ya)}")
    a_.mkdir(parents=True, exist_ok=True)
    for f in fs:
        shutil.copy(f, a_); print("copiado:", a_ / f.name)


def cmd_foto(a, bib):
    import motor_remotion
    d = buscar(bib, a.nombre)
    animal = (d / "animal.json").exists()
    if not animal and not (d / "muneco.json").exists():
        salir(f"{a.nombre} no es un muñeco ni un animal 3D")
    n, alto = componente(d.name), ""
    if animal:
        alto = " alto={1.5}"  # del tamaño de la foto, mida lo que mida
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        shutil.copytree(d, t / "personajes" / d.name)
        (t / "Foto.tsx").write_text(f'''import {{ Mundo }} from "../mundo3d";
import {{ {n} }} from "../personajes";
export const Foto = () => (
  <Mundo luz="cuarto" tinta={{0}} camara={{[{{ t: 0, en: [0, 1.2, 6.2], mira: [0, 1.02, 0], lente: 25 }}]}} sombras={{{{ radio: 3 }}}}>
    <mesh rotation={{[-Math.PI / 2, 0, 0]}} receiveShadow><planeGeometry args={{[60, 60]}} /><meshLambertMaterial color="#8d72c4" /></mesh>
    <{n}{alto} en={{[-1.15, 0, 0]}} giro={{12}} gestos={{[{{ t: 0, hace: "quieto", cara: "normal" }}]}} />
    <{n}{alto} en={{[0, 0, 0]}} gestos={{[{{ t: 0, hace: "{'quieto' if animal else 'asustarse'}", cara: "susto" }}]}} />
    <{n}{alto} en={{[1.15, 0, 0]}} giro={{-12}} gestos={{[{{ t: 0, hace: "{'sentarse' if animal else 'saludar'}", cara: "{'feliz' if animal else 'risa'}" }}]}} />
  </Mundo>
);
''', encoding="utf-8")
        e = {"remotion": "Foto.tsx#Foto", "frames": 60, "golpes": [], "subs": [], "transicion": "corte", "recorte": 0,
             "encuadre": "llenar", "movimiento": "fijo", "visual": ""}
        try:
            motor_remotion.dibujar({"W": 1400, "H": 1000, "fps": 30, "pro": False, "acento": "#FFD23F", "fondo": "#14161C",
                                    "titulares": "etiqueta", "subtitulos": "grupos", "escenas": [e]}, t, t, None, [(15, t / "foto.png")])  # antes de 0.7 s nadie parpadea
        except (motor_remotion.SinRemotion, RuntimeError) as ex:
            salir(f"no pude sacar la foto: {ex}")
        shutil.copy(t / "foto.png", d)
    print("foto:", d / "foto.png")


def cmd_exportar(a, bib):
    fs = [f for f in sorted(bib.glob("*/*")) if f.is_file() and not f.name.startswith(".") and "anteriores" not in f.parts]
    if not fs:
        salir(f"no hay personajes en {bib}")
    with zipfile.ZipFile(a.archivo, "w", zipfile.ZIP_DEFLATED) as z:
        for f in fs:
            z.write(f, Path("personajes") / f.relative_to(bib))
    print(f"listo: {a.archivo}")


def cmd_importar(a, bib):
    nuevos, ya = set(), set()
    with zipfile.ZipFile(a.archivo) as z:
        for i in z.infolist():
            # Solo carpeta/archivo de un personaje, con nombres sencillos: un zip no debe escribir en otro lado.
            m = re.fullmatch(r"(?:.*/)?personajes/([a-z0-9-]+)/([\w-][\w .-]*)", i.filename)
            if not m or i.is_dir() or Path(m[2]).suffix.lower() not in DIBUJOS | {".md", ".json"}:
                continue
            d = bib / m[1]
            if m[1] not in nuevos and d.exists():
                ya.add(m[1]); continue
            nuevos.add(m[1]); d.mkdir(parents=True, exist_ok=True)
            (d / m[2]).write_bytes(z.read(i))
    if not nuevos | ya:
        salir("ese .zip no trae una carpeta personajes/")
    print(f"agregados: {', '.join(sorted(nuevos)) or 'ninguno'}" + (f". Ya estaban, no los toqué: {', '.join(sorted(ya))}" if ya else ""))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    def orden(n, *pos):
        c = sub.add_parser(n); c.add_argument("--en", default="videos/personajes")
        for p in pos:
            c.add_argument(p)
        return c
    g = orden("guardar", "nombre")
    g.add_argument("--muneco"); g.add_argument("--animal"); g.add_argument("--dibujo", nargs="+"); g.add_argument("--quien"); g.add_argument("--cambiar", action="store_true")
    orden("lista"); orden("foto", "nombre"); orden("exportar", "archivo"); orden("importar", "archivo")
    orden("traer", "nombre").add_argument("--a", required=True)
    a = ap.parse_args()
    {"guardar": cmd_guardar, "lista": cmd_lista, "foto": cmd_foto, "traer": cmd_traer,
     "exportar": cmd_exportar, "importar": cmd_importar}[a.cmd](a, Path(a.en))


if __name__ == "__main__":
    main()
