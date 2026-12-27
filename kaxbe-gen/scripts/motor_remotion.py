"""Motor de Remotion: se instala solo la primera vez y dibuja el video sin audio.

Lo usa render.py. También sirve suelto:
  python motor_remotion.py preparar     instala el motor y las skills oficiales de Remotion
"""
import hashlib, json, os, re, shutil, subprocess, sys
from pathlib import Path

import personajes

ASSETS = Path(__file__).resolve().parent.parent / "assets"
PLANTILLA = ASSETS / "remotion"


class SinRemotion(Exception):
    """No se pudo preparar; render.py sigue con el motor sencillo."""


def correr(cmd, cwd, seg):
    try:
        r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=seg)
    except (OSError, subprocess.TimeoutExpired) as ex:
        return False, str(ex)
    return r.returncode == 0, (r.stdout + r.stderr)[-2500:]


def carpeta():
    h = hashlib.sha256((PLANTILLA / "package.json").read_bytes()).hexdigest()[:8]
    return Path(os.environ.get("KAXBE_GEN_CACHE", Path.home() / ".cache" / "kaxbe-gen")) / f"remotion-{h}"


def preparar():
    """Instala una sola vez, fuera del proyecto de la persona. Devuelve la carpeta del motor."""
    if not shutil.which("npm"):
        raise SinRemotion("falta Node.js")
    d = carpeta()
    if not (d / "listo").exists():
        print("preparando Remotion, solo la primera vez...", flush=True)
        d.mkdir(parents=True, exist_ok=True)
        shutil.copy(PLANTILLA / "package.json", d)
        ok, sal = correr(["npm", "install", "--no-audit", "--no-fund"], d, 600)
        if not ok:
            raise SinRemotion("npm no pudo instalarlo: " + sal[-300:])
        # Guías oficiales para escribir escenas. Son una ayuda: si fallan, el motor funciona igual.
        ok, _ = correr(["npx", "remotion", "skills", "add"], d, 90)
        if not ok:
            print("aviso: no se pudieron bajar las skills de Remotion; el video sale igual")
        (d / "listo").touch()
    return d


def poner_librerias(pagina, destino):
    """Deja junto a una página HTML las librerías que carga, para que no dependa de internet."""
    html = pagina.read_text(encoding="utf-8", errors="replace")
    if "gsap.min.js" in html:
        shutil.copy(preparar() / "node_modules" / "gsap" / "dist" / "gsap.min.js", destino)
    for propia in ("gestos.js", "estilos.js", "marca.js"):
        if propia in html:
            shutil.copy(ASSETS / propia, destino)


def navegador(d):
    """El navegador propio de Remotion o, si no se puede bajar, el Chrome del equipo."""
    marca = d / "navegador.txt"
    if marca.exists() and (not marca.read_text() or Path(marca.read_text()).exists()):
        ruta = marca.read_text()
    else:
        ok, _ = correr(["npx", "remotion", "browser", "ensure"], d, 240)
        ruta = "" if ok else next(filter(None, [
            os.environ.get("CHROME_PATH"), shutil.which("google-chrome"), shutil.which("chromium"),
            *[p for p in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                          "C:/Program Files/Google/Chrome/Application/chrome.exe") if Path(p).exists()],
            *map(str, sorted(Path(os.environ.get("PLAYWRIGHT_BROWSERS_PATH") or Path.home() / ".cache/ms-playwright")
                             .glob("chromium-*/chrome-linux*/chrome")))]), None)
        if ruta is None:
            raise SinRemotion("no hay navegador para dibujar")
        marca.write_text(ruta)
    return ["--browser-executable", ruta] if ruta else []


def copiar_escena(origen, destino):
    """Copia una escena .tsx con los archivos suyos que importa. Devuelve el texto de todos."""
    raiz, hechos, cola, texto = origen.parent, set(), [origen], ""
    while cola:
        a = cola.pop()
        if a in hechos:
            continue
        hechos.add(a)
        d = destino / a.relative_to(raiz)
        d.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(a, d)
        if a.suffix not in (".ts", ".tsx", ".js", ".jsx"):
            continue
        t = a.read_text(encoding="utf-8")
        texto += t
        for ref in re.findall(r"""(?:from|import)\s*\(?\s*["'](\.[^"']*)["']""", t):
            if re.fullmatch(r"(\.\./)+(mundo3d|personajes)", ref):
                continue
            b = (a.parent / ref).resolve()
            hay = next((c for c in (b, *(b.with_name(b.name + x) for x in (".ts", ".tsx", ".js", ".jsx"))) if c.is_file()), None)
            if hay is None or raiz not in hay.parents:
                raise RuntimeError(f"{a.name} importa '{ref}' y no está en la carpeta de la escena")
            cola.append(hay)
    return texto


def dibujar(props, base, tmp, salida, fotos=None):
    """props: el plan ya calculado. Las rutas de sus escenas son relativas a base.
    Con fotos, [(cuadro, archivo.png)], solo saca esos cuadros."""
    motor = preparar()
    # Copia de trabajo: así dos videos a la vez no se pisan.
    obra, pub = tmp / "obra", tmp / "obra" / "public"
    shutil.copytree(PLANTILLA / "src", obra / "src"); pub.mkdir()
    shutil.copy(PLANTILLA / "tsconfig.json", obra); shutil.copy(motor / "package.json", obra)
    os.symlink(motor / "node_modules", obra / "node_modules", target_is_directory=True)

    copiadas = {}
    def publicar(ref, con_carpeta=False):
        ruta, _, h = ref.partition("#")
        origen = (base / ruta).resolve()
        raiz = origen.parent if con_carpeta else origen
        if raiz not in copiadas:
            dest = pub / f"r{len(copiadas)}"
            if con_carpeta:
                shutil.copytree(raiz, dest, ignore=shutil.ignore_patterns("*.mp4", "*.mov", "*.wav", "node_modules", ".*"))
            else:
                dest.mkdir(); shutil.copy(origen, dest)
            copiadas[raiz] = dest.name
        if con_carpeta:
            poner_librerias(origen, pub / copiadas[raiz])
        return f"{copiadas[raiz]}/{origen.name}" + (f"#{h}" if h else "")

    importes, tabla, archivos, codigo = [], [], {}, ""
    for e in props["escenas"]:
        for k in ("imagen", "clip", "lottie"):
            if e.get(k):
                e[k] = publicar(e[k])
        if e.get("animacion"):
            e["animacion"] = publicar(e["animacion"], True)
        if e.get("remotion"):
            ruta, _, comp = e["remotion"].partition("#")
            origen = (base / ruta).resolve()
            if origen not in archivos:
                archivos[origen] = f"propia{len(archivos)}"
                codigo += copiar_escena(origen, obra / "src" / archivos[origen])
            alias = f"{archivos[origen]}_{comp}"
            linea = f'import {{ {comp} as {alias} }} from "./{archivos[origen]}/{origen.stem}";'
            if linea not in importes:
                importes.append(linea); tabla.append(f'  "{alias}": {alias},')
            e["remotion"] = alias
    if re.search(r"""["'](\.\./)+personajes["']""", codigo):
        bib = personajes.biblioteca(base)
        fuente, hay = personajes.modulo(bib)
        pide = {n.split(" as ")[0].strip() for g in re.findall(r"""import\s*\{([^}]*)\}\s*from\s*["'](?:\.\./)+personajes["']""", codigo)
                for n in g.split(",") if n.strip()}
        if pide - set(hay):
            raise RuntimeError(f"no está guardado: {', '.join(sorted(pide - set(hay)))}. En {bib or 'videos/personajes'} hay: {', '.join(hay) or 'ninguno'}")
        (obra / "src" / "personajes.tsx").write_text(fuente, encoding="utf-8")
    if importes:
        (obra / "src" / "propias.ts").write_text(
            'import type { ComponentType } from "react";\n' + "\n".join(importes)
            + "\n\nexport const propias: Record<string, ComponentType<{ dur: number; golpes: number[] }>> = {\n" + "\n".join(tabla) + "\n};\n",
            encoding="utf-8")
    # El 3D necesita WebGL; sin tarjeta gráfica, ANGLE lo resuelve por software.
    con_3d = "@remotion/three" in codigo or "/mundo3d" in codigo or "/personajes" in codigo
    gl = ["--gl=angle" if sys.platform in ("darwin", "win32") else "--gl=swangle"] if con_3d else []
    # Sin tarjeta gráfica, el mundo 3D tarda de 1 a 2 segundos por cuadro.
    limite = 3000 + (4 * sum(e["frames"] for e in props["escenas"]) if con_3d else 0)
    (obra / "props.json").write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
    nav = navegador(motor)
    if fotos:
        ok, sal = correr(["npx", "remotion", "bundle", "src/index.ts", "--out-dir=armado", "--log=error"], obra, 600)
        for cuadro, foto in fotos if ok else []:
            ok, sal = correr(["npx", "remotion", "still", "armado", "Video", str(foto), f"--frame={cuadro}",
                              "--props=props.json", "--log=error", *gl, *nav], obra, 600)
            if not ok:
                break
    else:
        ok, sal = correr(["npx", "remotion", "render", "src/index.ts", "Video", str(salida), "--props=props.json",
                          "--muted", "--codec=h264", "--crf=16", "--image-format=jpeg", "--jpeg-quality=92",
                          "--log=error", *gl, *nav], obra, limite)
    if not ok:
        err = re.sub(r"\x1b\[[0-9;]*m", "", sal)
        raise RuntimeError(err[-1500:])


if __name__ == "__main__":
    if sys.argv[1:] != ["preparar"]:
        sys.exit(__doc__)
    try:
        d = preparar()
    except SinRemotion as ex:
        sys.exit(f"ERROR: {ex}")
    print("motor:", d)
    print("guías para escribir escenas:", d / ".claude" / "skills" / "remotion-markup" / "SKILL.md")
