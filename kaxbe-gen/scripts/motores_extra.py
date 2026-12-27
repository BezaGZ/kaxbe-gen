"""Escenas de Manim y HyperFrames: cada una se graba como clip y render.py la usa como cualquier otro.

Lo usa render.py. También sirve suelto:
  python motores_extra.py manim          instala Manim la primera vez y dice si quedó listo
  python motores_extra.py hyperframes    lo mismo con HyperFrames
"""
import os, re, shutil, subprocess, sys
from pathlib import Path

MANIM = "manim==0.22.1"
HYPERFRAMES = "hyperframes@0.10.76"
CACHE = Path(os.environ.get("KAXBE_GEN_CACHE", Path.home() / ".cache" / "kaxbe-gen"))


class NoDisponible(Exception):
    """El mensaje dice qué falta instalar."""


def correr(cmd, cwd=None, env=None, seg=1500):
    try:
        r = subprocess.run([str(c) for c in cmd], cwd=cwd, env=env, capture_output=True, text=True, timeout=seg)
    except (OSError, subprocess.TimeoutExpired) as ex:
        return False, str(ex)
    return r.returncode == 0, re.sub(r"\x1b\[[0-9;]*m", "", r.stdout + r.stderr)[-1800:]


def python_manim():
    """Manim vive en su propio entorno, para no tocar el Python de la persona."""
    d = CACHE / MANIM.replace("==", "-")
    py = d / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if not (d / "listo").exists():
        print("preparando Manim, solo la primera vez...", flush=True)
        ok, sal = correr([sys.executable, "-m", "venv", d])
        if ok:
            ok, sal = correr([py, "-m", "pip", "install", "-q", MANIM])
        if not ok:
            falta = {"darwin": "brew install cairo pkg-config",
                     "linux": "sudo apt install build-essential python3-dev libcairo2-dev libpango1.0-dev"}.get(sys.platform)
            raise NoDisponible("no se pudo instalar Manim" + (f"; ejecuta: {falta}\n" if falta else ":\n") + sal[-600:])
        (d / "listo").touch()
    return py


def grabar_manim(ref, base, W, H, fps, fondo, tmp, destino):
    archivo, _, escena = ref.partition("#")
    origen = (base / archivo).resolve()
    media = tmp / f"manim-{destino.stem}"
    media.mkdir()
    # El alto lógico de Manim es 8; en vertical se fija el ancho para que nada quede fuera.
    ancho, alto = (8 * W / H, 8) if W >= H else (8, 8 * H / W)
    (media / "manim.cfg").write_text(f"[CLI]\npixel_width = {W}\npixel_height = {H}\nframe_rate = {fps}\n"
                                     f"frame_width = {ancho}\nframe_height = {alto}\nbackground_color = {fondo}\n", encoding="utf-8")
    ok, sal = correr([python_manim(), "-m", "manim", "render", "--config_file", media / "manim.cfg", "--media_dir", media,
                      "-o", "escena", "-v", "ERROR", "--progress_bar", "none", origen, escena], cwd=origen.parent)
    videos = [v for v in media.rglob("escena.mp4") if "partial_movie_files" not in v.parts]
    if not ok or not videos:
        pista = "\nMathTex y Tex necesitan LaTeX; usa Text con símbolos o instala LaTeX" if "latex" in sal.lower() else ""
        raise RuntimeError(f"Manim no pudo grabar {ref}:\n{sal}{pista}")
    shutil.move(videos[0], destino)


def orden_hyperframes():
    if not shutil.which("npx"):
        raise NoDisponible("HyperFrames necesita Node.js 22.19 o más nuevo (nodejs.org)")
    v = subprocess.run(["node", "--version"], capture_output=True, text=True).stdout.strip()
    if tuple(map(int, re.findall(r"\d+", v)[:2])) < (22, 19):
        raise NoDisponible(f"HyperFrames necesita Node.js 22.19 o más nuevo y aquí hay {v}")
    return ["npx", "-y", HYPERFRAMES]


def entorno_hyperframes():
    # Sin avisos de uso: nada del proyecto de la persona sale del equipo.
    return {**os.environ, "HYPERFRAMES_NO_TELEMETRY": "1", "DO_NOT_TRACK": "1", "HYPERFRAMES_NO_UPDATE_CHECK": "1"}


def grabar_hyperframes(ref, base, W, H, fps, fondo, tmp, destino):
    ok, sal = correr([*orden_hyperframes(), "render", "--quality", "looks", "--fps", fps, "--quiet", "-o", destino],
                     cwd=(base / ref).resolve(), env=entorno_hyperframes())
    if not ok or not destino.exists():
        raise RuntimeError(f"HyperFrames no pudo grabar {ref}:\n{sal}")


GRABAR = {"manim": grabar_manim, "hyperframes": grabar_hyperframes}


def convertir(plan, base, W, H, fps, fondo, tmp):
    """Cambia cada escena de estos motores por su clip ya grabado."""
    for i, e in enumerate(plan["escenas"], 1):
        for k, grabar in GRABAR.items():
            if e.get(k):
                print(f"grabando la escena {i} con {k}...", flush=True)
                clip = tmp / f"{k}{i}.mp4"
                grabar(e.pop(k), base, W, H, fps, fondo, tmp, clip)
                e.update(clip=str(clip), recorte_inicio=0)


if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["manim"]:
            print("listo:", python_manim())
        elif sys.argv[1:] == ["hyperframes"]:
            cmd = orden_hyperframes()
            ok, sal = correr([*cmd, "--version"], env=entorno_hyperframes())
            print("listo: HyperFrames", sal.strip()) if ok else sys.exit("ERROR: " + sal)
        else:
            sys.exit(__doc__)
    except NoDisponible as ex:
        sys.exit(f"ERROR: {ex}")
