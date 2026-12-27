#!/usr/bin/env python3
"""Escucha un video o audio con Gemini y dice cómo es la voz: acento, tono, ritmo, y cómo pedir una parecida.

Uso (requiere GEMINI_API_KEY y ffmpeg):
  python escuchar.py ejemplo.mp4                    ficha de cada voz, música, efectos y transcripción
  python escuchar.py ejemplo.mp4 --hasta 60         solo el primer minuto
  python escuchar.py video.mp4 --pregunta "¿La voz suena apagada en algún momento?"
El audio se envía a Google. En el nivel gratuito puede usarlo para mejorar sus productos: avísalo si es privado.
"""
import argparse, base64, json, os, subprocess, sys, tempfile, time, urllib.error, urllib.request
from pathlib import Path

URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
FICHA = """Escucha este audio y contesta en español, breve y sin adornos. Describe solo lo que se oye; no digas quién es la persona.
Para cada voz:
- Papel (narrador o personaje) y desde qué segundo habla
- Suena a hombre, mujer o niño, y edad aproximada
- Acento: país o región más probable, segunda opción, seguridad (alta, media o baja) y las palabras o sonidos en que te basas
- Tono, energía y ritmo, con palabras por minuto aproximadas
- Si parece voz generada por computadora o persona real, y por qué. Si no se puede saber, dilo
Después:
- Música y efectos: qué son y en qué segundo entran
- Instrucción para una voz sintética parecida, en una línea: carácter, ritmo y ánimo
- Transcripción completa con el segundo en que empieza cada frase"""


def salir(m):
    sys.exit(f"ERROR: {m}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("archivo"); ap.add_argument("--pregunta"); ap.add_argument("--hasta", type=float, default=600, help="segundos que escucha (600)")
    ap.add_argument("--modelo", default="gemini-3.8-flash")
    a = ap.parse_args()
    if not Path(a.archivo).is_file():
        salir(f"no existe {a.archivo}")
    clave = os.environ.get("GEMINI_API_KEY")
    if not clave:
        salir("falta GEMINI_API_KEY. Sin clave, sube el video en Google AI Studio y haz ahí la pregunta. Ver references/voz.md")
    with tempfile.TemporaryDirectory() as d:
        mp3 = Path(d) / "a.mp3"
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.archivo, "-t", str(a.hasta), "-vn", "-ac", "1", "-b:a", "96k", str(mp3)], capture_output=True, text=True)
        if r.returncode or not mp3.exists():
            salir("no pude sacar el audio; ¿el video tiene sonido? " + r.stderr[-300:])
        dato = base64.b64encode(mp3.read_bytes()).decode()
    if len(dato) > 19_000_000:
        salir("el audio pasa de 20 MB; baja --hasta")
    cuerpo = {"model": a.modelo, "input": [{"type": "text", "text": a.pregunta or FICHA}, {"type": "audio", "data": dato, "mime_type": "audio/mp3"}]}
    pet = urllib.request.Request(URL, json.dumps(cuerpo).encode(), {"x-goog-api-key": clave, "Content-Type": "application/json"})
    for intento in range(4):
        try:
            with urllib.request.urlopen(pet, timeout=180) as r:
                datos = json.load(r)
            break
        except urllib.error.HTTPError as ex:
            if ex.code in (429, 500, 503) and intento < 3:
                time.sleep(8 * 2 ** intento)
                continue
            salir(f"Gemini respondió {ex.code}: {ex.read().decode(errors='replace')[:400]}")
        except urllib.error.URLError as ex:
            salir(f"no hay conexión con Gemini: {ex.reason}")
    texto = "\n".join(c["text"] for p in datos.get("steps", []) if p.get("type") == "model_output" for c in p.get("content", []) if c.get("type") == "text")
    if not texto.strip():
        salir("Gemini no devolvió texto")
    print(texto)


if __name__ == "__main__":
    main()
