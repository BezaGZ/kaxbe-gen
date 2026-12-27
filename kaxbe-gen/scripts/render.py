#!/usr/bin/env python3
"""Convierte un plan.json en un video MP4 con voz, subtítulos, efectos y música.

Uso:
  python render.py plan.json -o video.mp4      genera el video (y video.srt)
  python render.py plan.json --revisar         solo revisa el plan, no genera nada
  python render.py plan.json --hoja hoja.png   una imagen de cada escena, para aprobar antes del video
  python render.py plan.json --prompts p.md    exporta los prompts de cada escena
  python render.py plan.json --guion g.txt     exporta la narración para Google AI Studio

Requiere ffmpeg y Pillow. Voz: Gemini (Puck), un audio ya descargado, Piper o `say`.
Dibuja con Remotion, que se instala solo si hay Node. Sin él usa un motor sencillo,
que para escenas HTML requiere Playwright (con Remotion no hace falta).
Las rutas del plan son relativas a la carpeta de plan.json.
Una escena sin imagen ni clip sale como tarjeta de storyboard, para revisar
el ritmo antes de gastar créditos.
"""
import argparse, array, base64, difflib, hashlib, json, math, os, random, re, shutil, subprocess
import sys, tempfile, time, urllib.error, urllib.request, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

import motor_remotion
import motores_extra
import ritmo

FPS = 30
TAM = {"vertical": (1080, 1920), "horizontal": (1920, 1080), "cuadrado": (1080, 1080)}
VISUALES = ("imagen", "clip", "animacion", "remotion", "lottie", "manim", "hyperframes",
            "tarjeta", "comando")
CLAVES_PLAN = {"titulo", "tipo", "formato", "estilo", "voz", "musica", "volumen_musica", "subtitulos",
               "titulares", "duracion_objetivo", "motor", "al_ritmo", "escenas"}
CLAVES_ESCENA = {*VISUALES, "narracion", "texto", "texto_desde", "texto_hasta", "sfx", "volumen_sfx", "duracion", "pausa", "movimiento",
                 "encuadre", "resaltar", "recorte_inicio", "volumen_clip", "visual", "prompt_imagen",
                 "prompt_video", "estilo_voz", "audio", "decision", "transicion"}
TRANSICIONES = {"corte", "fundido", "deslizar", "barrido"}
PALABRAS_POR_SEGUNDO = 2.5  # ritmo medido con las voces de prueba en español
PAUSA = .2  # respiro tras la voz de cada escena
MOVS = {"acercar", "alejar", "izquierda", "derecha", "fijo"}
SFX = {"golpe", "pop", "whoosh", "latido"}
MUSICA = {"tension", "juguetona", "pulso"}
FUENTES = [
    "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/Library/Fonts/Arial Bold.ttf", "C:/Windows/Fonts/arialbd.ttf",
]
MONO = [
    "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
    "/System/Library/Fonts/Menlo.ttc", "C:/Windows/Fonts/consola.ttf",
]
SR = 44100
TIPOS = ("rafaga", "partes", "tema", "didactico", "anuncio", "marca")


def salir(msg):
    sys.exit("ERROR: " + msg)


def ff(*args):
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", *map(str, args)],
                       capture_output=True, text=True)
    if r.returncode:
        salir("ffmpeg falló:\n" + r.stderr[-1500:])


def duracion(ruta):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(ruta)], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        salir(f"no se pudo leer la duración de {ruta}")


# ---------- plan ----------
def desconocidas(d, validas, donde):
    out = []
    for k in d:
        if k not in validas:
            c = difflib.get_close_matches(k, validas, 1)
            out.append(f"{donde}: no conozco '{k}'" + (f", ¿quisiste decir '{c[0]}'?" if c else ""))
    return out


def estimar(plan):
    """Segundos aproximados del video, antes de generar la voz."""
    return sum(max(float(e.get("duracion", 0)), len(e.get("narracion", "").split()) / PALABRAS_POR_SEGUNDO
                   + float(e.get("pausa", PAUSA))) for e in plan["escenas"])


def comparar_duracion(plan, real, que):
    meta = plan.get("duracion_objetivo")
    if meta and abs(real - meta) > .12 * meta:
        n = round(abs(meta - real) * PALABRAS_POR_SEGUNDO)
        print(f"aviso: {que} {real:.0f} s y pediste {meta} s; {'agrega' if real < meta else 'quita'} unas {n} palabras")


def revisar(plan, base):
    """Devuelve (errores, avisos)."""
    err, av = desconocidas(plan, CLAVES_PLAN, "plan"), []
    if plan.get("tipo") not in (None, *TIPOS):
        err.append(f"tipo debe ser uno de {list(TIPOS)}")
    if plan.get("formato", "vertical") not in TAM:
        err.append(f"formato debe ser uno de {sorted(TAM)}")
    esc = plan.get("escenas") or []
    if not esc:
        err.append("el plan no tiene escenas")
    completo = plan.get("voz", {}).get("audio_completo")
    if completo and not (base / completo).exists():
        err.append(f"no existe voz.audio_completo '{completo}'")
    v = plan.get("voz", {})
    if v.get("motor") == "piper" and not (base / v.get("modelo", "")).is_file():
        err.append(f"no encuentro voz.modelo '{v.get('modelo', '')}' (ruta desde la carpeta del plan)")
    if plan.get("motor", "auto") not in ("auto", "remotion", "sencillo"):
        err.append("motor debe ser auto, remotion o sencillo")
    m = plan.get("musica")
    if m and m not in MUSICA and not (base / m).exists():
        err.append(f"no existe la música '{m}' (incluidas: {sorted(MUSICA)})")
    if plan.get("subtitulos") not in (None, True, False, "palabra", "caja"):
        err.append('subtitulos es true, false, "palabra" (una a la vez) o "caja" (chicos, arriba)')
    if plan.get("titulares") not in (None, "etiqueta", "dorado", "oscuro"):
        err.append("titulares es etiqueta, dorado u oscuro")
    if plan.get("al_ritmo") and not m:
        err.append("al_ritmo necesita musica")
    for i, e in enumerate(esc, 1):
        err += desconocidas(e, CLAVES_ESCENA, f"escena {i}")
        for k in ("imagen", "clip", "animacion", "remotion", "lottie", "manim", "audio"):
            if e.get(k) and not (base / e[k].split("#")[0]).exists():
                err.append(f"escena {i}: no existe {k} '{e[k]}'")
        if sum(bool(e.get(k)) for k in VISUALES) > 1:
            err.append(f"escena {i}: usa solo uno de {', '.join(VISUALES)}")
        if e.get("movimiento", "acercar") not in MOVS:
            err.append(f"escena {i}: movimiento debe ser uno de {sorted(MOVS)}")
        if e.get("transicion", "corte") not in TRANSICIONES:
            err.append(f"escena {i}: transicion debe ser una de {sorted(TRANSICIONES)}")
        if e.get("remotion") and not re.search(r"\.tsx?#[A-Z]\w*$", e["remotion"]):
            err.append(f"escena {i}: remotion se escribe 'archivo.tsx#Componente'")
        if e.get("manim") and not re.search(r"\.py#[A-Za-z_]\w*$", e["manim"]):
            err.append(f"escena {i}: manim se escribe 'archivo.py#Escena'")
        if e.get("hyperframes") and not (base / e["hyperframes"] / "index.html").exists():
            err.append(f"escena {i}: hyperframes es la carpeta del proyecto, con su index.html; no está en '{e['hyperframes']}'")
        elif e.get("hyperframes"):
            html = (base / e["hyperframes"] / "index.html").read_text(encoding="utf-8")
            med = [re.search(rf'data-{k}="(\d+)"', html) for k in ("width", "height")]
            if all(med) and tuple(int(x.group(1)) for x in med) != TAM.get(plan.get("formato", "vertical")):
                err.append(f"escena {i}: el proyecto de hyperframes mide {med[0].group(1)}x{med[1].group(1)} "
                           f"y el video es {plan.get('formato', 'vertical')}; acomódalo en vez de recortarlo")
        if e.get("lottie") and not e["lottie"].endswith(".json"):
            err.append(f"escena {i}: lottie debe ser un .json; en LottieFiles descárgalo como 'Lottie JSON', no .lottie")
        s = e.get("sfx")
        if s and s not in SFX and not (base / s).exists():
            err.append(f"escena {i}: no existe el efecto '{s}' (incluidos: {sorted(SFX)})")
        r = e.get("resaltar")
        if r and (len(r) != 4 or not all(0 <= v <= 1 for v in r)):
            err.append(f"escena {i}: resaltar es [x, y, ancho, alto] en fracciones de 0 a 1")
        if r and not e.get("imagen"):
            err.append(f"escena {i}: resaltar solo funciona con imagen")
        t, c = e.get("tarjeta"), e.get("comando")
        if t and not (isinstance(t, dict) and isinstance(t.get("titulo"), str) and isinstance(t.get("puntos", []), list)):
            err.append(f'escena {i}: tarjeta se escribe {{"titulo": "...", "subtitulo": "...", "puntos": ["..."]}}')
        if c and not (isinstance(c, dict) and isinstance(c.get("lineas"), list) and c["lineas"]):
            err.append(f'escena {i}: comando se escribe {{"lineas": ["$ orden", "respuesta"]}}')
        d = e.get("decision")
        if d and not (d.get("a") and d.get("b")):
            err.append(f"escena {i}: decision necesita a y b")
        elif d and max(len(d[k].split()) for k in "ab") > 5:
            av.append(f"escena {i}: una opción pasa de 5 palabras; cuesta leerla y votar a tiempo")
        if not (e.get("narracion") or e.get("audio") or e.get("duracion")):
            err.append(f"escena {i}: pon narracion, audio o duracion")
        if not any(e.get(k) for k in VISUALES):
            av.append(f"escena {i}: sin imagen, clip ni animación, saldrá como storyboard")
    if esc and plan.get("tipo") not in ("didactico", "marca"):
        n = len(esc[0].get("narracion", "").split())
        if n > 12:
            av.append(f"el gancho tiene {n} palabras; en 3 segundos caben unas 8 a 12")
        if not esc[0].get("texto"):
            av.append("la primera escena no tiene texto en pantalla (mucha gente empieza sin sonido)")
    if esc and plan.get("tipo") == "anuncio" and not (esc[-1].get("texto") or esc[-1].get("tarjeta") or esc[-1].get("hyperframes")):
        av.append("el anuncio termina sin decir qué hacer; pon la llamada a la acción en texto o en una tarjeta")
    return err, av


def exportar_prompts(plan, destino):
    out = [f"# Prompts: {plan.get('titulo', '')}", ""]
    for i, e in enumerate(plan["escenas"], 1):
        out.append(f"## Escena {i}")
        if e.get("narracion"):
            out.append(f"Voz: {e['narracion']}")
        for k, t in (("prompt_imagen", "Imagen"), ("prompt_video", "Animación")):
            if e.get(k):
                out += ["", f"**{t}**", "```", e[k], "```"]
        out.append("")
    Path(destino).write_text("\n".join(out), encoding="utf-8")


# ---------- audio ----------
def escribir_wav(ruta, muestras):
    pico = max(1e-6, max(abs(x) for x in muestras))
    k = 0.85 * 32767 / pico
    with wave.open(str(ruta), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(array.array("h", (int(x * k) for x in muestras)).tobytes())


def sintetizar(nombre, ruta):
    """Efectos y música sencillos hechos por código, sin problemas de derechos."""
    sen, exp, tau, rnd = math.sin, math.exp, 2 * math.pi, random.Random(7)
    if nombre == "golpe":
        s = [sen(tau * (45 * t + 6 * (1 - exp(-t * 18)))) * exp(-t * 5)
             for t in (i / SR for i in range(SR))]
    elif nombre == "pop":
        s = [sen(tau * (500 * t + 2500 * t * t)) * exp(-t * 35)
             for t in (i / SR for i in range(SR // 5))]
    elif nombre == "whoosh":
        s, y, n = [], 0.0, SR // 2
        for i in range(n):
            p = i / n
            y += (0.02 + 0.25 * sen(math.pi * p)) * (rnd.uniform(-1, 1) - y)
            s.append(y * sen(math.pi * p) ** 2)
    elif nombre == "latido":
        s = [0.0] * int(SR * 1.8)
        for ini, vol in ((0, 1), (.28, .7), (.95, 1), (1.23, .7)):
            for i in range(int(SR * .25)):
                t = i / SR
                s[int(ini * SR) + i] += vol * sen(tau * 55 * t) * exp(-t * 16)
    elif nombre == "tension":  # bucle de 8 s; frecuencias múltiplos de 1/8 Hz
        voces = [(55, .5, 1), (55.25, .5, 1), (82.5, .28, 2), (110, .2, 1), (130.875, .16, 3)]
        s = [sum(a * sen(tau * f * t) * (.6 + .4 * sen(tau * k * t / 8)) for f, a, k in voces)
             for t in (i / SR for i in range(SR * 8))]
    elif nombre == "pulso":  # 120 golpes por minuto, bucle de 8 s: bombo, bajo y acordes
        s, acordes = [0.0] * (SR * 8), [(45, 57, 60, 64), (41, 57, 60, 65), (48, 55, 60, 64), (43, 55, 59, 62)]
        hz = lambda n: 440 * 2 ** ((n - 69) / 12)
        def nota(ini, dur, f):
            a = int(ini * SR)
            for i in range(int(dur * SR)):
                s[(a + i) % len(s)] += f(i / SR)
        for j in range(16):
            fuerte = 1 if j % 4 == 0 else .75
            nota(j / 2, .3, lambda t: fuerte * sen(tau * (48 * t + 5 * (1 - exp(-t * 30)))) * exp(-t * 11))
            nota(j / 2 + .25, .06, lambda t: .13 * rnd.uniform(-1, 1) * exp(-t * 70))
            bajo = hz(acordes[j // 4][0])
            nota(j / 2 + .25, .22, lambda t: .34 * (sen(tau * bajo * t) + .3 * sen(tau * 2 * bajo * t)) * exp(-t * 7) * min(1, t * 200))
        for j, ac in enumerate(acordes):
            fs = [hz(x) for x in ac[1:]]
            nota(j * 2, 2, lambda t: .07 * min(1, t * 8, (2 - t) * 8) * sum(sen(tau * f * t) + .25 * sen(tau * 2 * f * t) for f in fs))
    else:  # juguetona: notas cortas en bucle de 8 s
        s = [0.0] * (SR * 8)
        notas = [60, 64, 67, 72, 69, 67, 64, 62, 57, 60, 64, 69, 67, 64, 62, 59]
        for j in range(32):
            f = 440 * 2 ** ((notas[j % 16] - 69) / 12)
            ini = j * SR // 4
            for i in range(int(SR * .4)):
                t = i / SR
                s[(ini + i) % len(s)] += (sen(tau * f * t) + .3 * sen(tau * 2 * f * t)) \
                    * exp(-t * 9) * min(1, t * 200) * (1 if j % 4 == 0 else .7)
    escribir_wav(ruta, s)


def voz_gemini(texto, voz, destino):
    """Voces de Google (Puck, Charon, Kore...). La clave sale de GEMINI_API_KEY."""
    clave = os.environ.get("GEMINI_API_KEY")
    if not clave:
        salir("falta GEMINI_API_KEY. Sin clave: descarga el audio de Google AI Studio y ponlo "
              "en voz.audio_completo. Ver references/voz.md")
    contenido = {"type": "text", "text": texto}
    if voz.get("estilo"):
        contenido["annotations"] = [{"type": "speech_metadata", "style": voz["estilo"]}]
    cuerpo = {"model": voz.get("modelo", "gemini-3.8-flash-tts"),
              "input": [{"type": "user_input", "content": [contenido]}],
              "response_format": {"type": "audio"},
              "generation_config": {"speech_config": [{"voice": voz.get("nombre", "Puck")}]}}
    pet = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        json.dumps(cuerpo).encode(), {"x-goog-api-key": clave, "Content-Type": "application/json"})
    for intento in range(4):
        try:
            with urllib.request.urlopen(pet, timeout=120) as resp:
                datos = json.load(resp)
            break
        except urllib.error.HTTPError as ex:
            if ex.code in (429, 500, 503) and intento < 3:
                time.sleep(8 * 2 ** intento)
                continue
            salir(f"Gemini respondió {ex.code}: {ex.read().decode(errors='replace')[:400]}")
        except urllib.error.URLError as ex:
            salir(f"no hay conexión con Gemini: {ex.reason}")
    audios = [c["data"] for paso in datos.get("steps", []) if paso.get("type") == "model_output"
              for c in paso.get("content", []) if c.get("type") == "audio"]
    if not audios:
        salir("Gemini no devolvió audio")
    destino.write_bytes(base64.b64decode(audios[-1]))


def hacer_voz(texto, voz, base, destino):
    motor = voz.get("motor", "gemini")
    if motor == "gemini":
        voz_gemini(texto, voz, destino)
    elif motor == "say":
        tmp = destino.with_suffix(".aiff")
        r = subprocess.run(["say", "-o", str(tmp), *(["-v", voz["nombre"]] if voz.get("nombre") else []),
                            texto], capture_output=True, text=True)
        if r.returncode:
            salir("say falló: " + r.stderr)
        ff("-i", tmp, destino); tmp.unlink()
    elif motor == "piper":
        if not voz.get("modelo"):
            salir("falta voz.modelo (archivo .onnx de Piper). Ver references/voz.md")
        r = subprocess.run([sys.executable, "-m", "piper", "-m", str(base / voz["modelo"]), "-f", str(destino),
                            "--length-scale", str(1 / float(voz.get("velocidad", 1)))],
                           input=texto, capture_output=True, text=True)
        if r.returncode:
            salir("piper falló: " + r.stderr[-800:])
    else:
        salir("voz.motor debe ser gemini, piper, say o ninguna")


def pausas(ruta, total):
    """Pausas del habla. Solo oye de 80 a 900 Hz: ahí está la voz y no las respiraciones."""
    voz = "highpass=f=80,lowpass=f=900"
    def medir(filtro):
        return subprocess.run(["ffmpeg", "-i", str(ruta), "-af", f"{voz},{filtro}", "-f", "null", "-"],
                              capture_output=True, text=True).stderr
    pico = re.search(r"max_volume: (-?[\d.]+) dB", medir("volumedetect"))
    if not pico:
        salir(f"no se pudo leer el audio {ruta}")
    r = medir(f"silencedetect=noise={float(pico.group(1)) - 32}dB:d=0.2")
    ini = [max(0, float(x)) for x in re.findall(r"silence_start: (-?[\d.]+)", r)]
    fin = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)] + [total]
    out = []
    for x, y in zip(ini, fin):
        if out and x - out[-1][1] < .12:  # un chasquido no parte la pausa en dos
            out[-1][1] = y
        else:
            out.append([x, y])
    return out


def partir_audio(ruta, textos, tmp):
    """Corta un solo audio en una parte por escena, usando las pausas como cortes."""
    if len(textos) == 1:
        return [ruta]
    total = duracion(ruta)
    sil = pausas(ruta, total)
    ini = sil.pop(0)[1] if sil and sil[0][0] < .05 else 0
    fin = sil.pop()[0] if sil and sil[-1][1] > total - .05 else total
    n, m = len(textos), len(sil)
    if m < n - 1:
        salir(f"el audio tiene {m} pausas y se necesitan {n - 1}. Entrega un audio por escena")
    # Tramos de voz entre pausas: de "desde[a]" a "hasta[b]" van los tramos a..b.
    desde, hasta = [ini] + [y for _, y in sil], [x for x, _ in sil] + [fin]
    habla = [0]
    for x, y in zip(desde, hasta):
        habla.append(habla[-1] + y - x)
    ritmo = habla[-1] / sum(map(len, textos))
    espera = [len(t) * ritmo for t in textos]
    # Reparte los tramos: cada escena dura lo que pide su texto y los cortes caen en pausas largas.
    inf = float("inf")
    costo = [[inf] * (m + 2) for _ in range(n + 1)]; de = [[0] * (m + 2) for _ in range(n + 1)]
    costo[0][0] = 0
    for i in range(1, n + 1):
        for b in range(i, m + 2):
            premio = 2 * min(sil[b - 1][1] - sil[b - 1][0], 1.2) if b <= m else 0
            for a in range(i - 1, b):
                c = costo[i - 1][a] + ((habla[b] - habla[a] - espera[i - 1]) / (.4 + .2 * espera[i - 1])) ** 2 - premio
                if c < costo[i][b]:
                    costo[i][b], de[i][b] = c, a
    tramos, b = [], m + 1
    for i in range(n, 0, -1):
        tramos.append((de[i][b], b)); b = de[i][b]
    out = []
    print("escenas en el audio (s):")
    for i, (a, b) in enumerate(reversed(tramos)):
        # Deja un margen para no comerse consonantes suaves, sin pasar de la mitad de la pausa.
        x = max(0, desde[a] - (min(.15, (sil[a - 1][1] - sil[a - 1][0]) / 2) if a else .15))
        y = min(total, hasta[b - 1] + (min(.25, (sil[b - 1][1] - sil[b - 1][0]) / 2) if b <= m else .25))
        print(f"  {i + 1:2}: {x:5.1f} a {y:5.1f}  {textos[i][:48]}")
        p = tmp / f"parte{i}.wav"
        # atrim y no -ss: en los .wav de AI Studio la búsqueda de ffmpeg devuelve audio vacío.
        ff("-i", ruta, "-af", f"atrim={x:.3f}:{y:.3f},asetpts=PTS-STARTPTS", p)
        out.append(p)
    return out


def comprobar_voces(plan, voces):
    """Se detiene si a una escena le falta voz: casi siempre es un corte mal hecho."""
    mal = []
    for i, (e, v) in enumerate(zip(plan["escenas"], voces), 1):
        if v and e.get("narracion"):
            d, pide = duracion(v), len(e["narracion"].split()) / PALABRAS_POR_SEGUNDO
            if d < .4 * pide:
                mal.append(f"escena {i}: la voz dura {d:.1f} s y su texto pide unos {pide:.1f} s")
    if mal:
        salir("\n  " + "\n  ".join(mal) + "\nRevisa que el audio diga lo mismo que la narración, o entrega un audio por escena")


def preparar_voces(plan, base, tmp):
    """Devuelve el audio de cada escena. Guarda las voces en voces/ para no pagarlas dos veces."""
    voz, esc = plan.get("voz", {}), plan["escenas"]
    res = [base / e["audio"] if e.get("audio") else None for e in esc]
    falta = [i for i, e in enumerate(esc) if e.get("narracion") and not res[i]]
    if voz.get("motor") == "ninguna" or not falta:
        return res
    if voz.get("audio_completo"):
        for i, p in zip(falta, partir_audio(base / voz["audio_completo"], [esc[i]["narracion"] for i in falta], tmp)):
            res[i] = p
        return res
    carpeta = base / "voces"; carpeta.mkdir(exist_ok=True)
    for i in falta:
        v = {**voz, **({"estilo": esc[i]["estilo_voz"]} if esc[i].get("estilo_voz") else {})}
        t = esc[i]["narracion"].replace("…", "...")
        h = hashlib.sha256(json.dumps([t, v], sort_keys=True).encode()).hexdigest()[:12]
        res[i] = carpeta / f"{h}.wav"
        if not res[i].exists():
            nuevo = tmp / f"voz{i}.wav"
            hacer_voz(t, v, base, nuevo); shutil.move(nuevo, res[i])
    return res


def animar(ref, base, dur, W, H, destino, golpes=()):
    if not shutil.which("node"):
        salir("las escenas animadas necesitan Node.js (nodejs.org); instálalo y vuelve a generar")
    env = dict(os.environ)
    if "NODE_PATH" not in env and shutil.which("npm"):
        env["NODE_PATH"] = subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()
    if "CHROME_PATH" not in env:
        c = shutil.which("google-chrome") or shutil.which("chromium")
        if c:
            env["CHROME_PATH"] = c
    archivo, _, h = ref.partition("#")
    pagina = base / archivo
    if re.search(r"(gsap\.min|gestos|estilos|marca)\.js", pagina.read_text(encoding="utf-8", errors="replace")):
        # Se graba una copia para no dejar librerías en la carpeta de la persona.
        copia = destino.with_suffix("")
        shutil.copytree(pagina.parent, copia, ignore=shutil.ignore_patterns("*.mp4", "*.mov", "*.wav", "node_modules", ".*"))
        try:
            motor_remotion.poner_librerias(pagina, copia)
        except motor_remotion.SinRemotion as ex:
            salir(f"{archivo} usa GSAP y no se pudo instalar: {ex}")
        pagina = copia / pagina.name
    r = subprocess.run(["node", str(Path(__file__).with_name("capturar.cjs")), f"{pagina}#{h}",
                        str(dur), str(W), str(H), str(FPS), str(destino), json.dumps(list(golpes))], capture_output=True, text=True, env=env)
    if "Cannot find module 'playwright'" in r.stderr:
        salir("sin Remotion, las escenas animadas necesitan Playwright: npm i -g playwright && npx playwright install chromium")
    if r.returncode:
        salir(f"no se pudo grabar {ref}: {r.stderr[-800:]}")


# ---------- dibujo ----------
class Dibujo:
    def __init__(self, plan):
        self.W, self.H = TAM[plan.get("formato", "vertical")]
        est = plan.get("estilo", {})
        self.acento = est.get("acento", "#FFD23F")
        self.fondo = est.get("fondo", "#14161C")
        self.ruta = est.get("fuente") or next((f for f in FUENTES if Path(f).exists()), None)
        if not self.ruta:
            salir("no encontré una fuente; pon la ruta de un .ttf en estilo.fuente")
        self.u = min(self.W, self.H) / 1080
        self.pro = plan.get("tipo") == "didactico"

    def f(self, px):
        return ImageFont.truetype(self.ruta, int(px * self.u))

    def lineas(self, texto, fuente, ancho):
        out = []
        for parrafo in texto.split("\n"):
            act = ""
            for p in parrafo.split():
                if act and fuente.getlength(act + " " + p) > ancho:
                    out.append(act); act = p
                else:
                    act = (act + " " + p).strip()
            out.append(act)
        return out

    def rotulo(self, texto, px, ancho, color="white", caja=None):
        """Texto centrado en PNG transparente, con contorno o con caja de color."""
        fu = self.f(px)
        ls = self.lineas(texto, fu, ancho)
        alto = int(px * self.u * 1.18)
        bor = 0 if caja else max(3, int(px * self.u * .11))
        m = int(px * self.u * .4) if caja else bor + 4
        w = int(max(fu.getlength(l) for l in ls)) + 2 * m
        im = Image.new("RGBA", (w, alto * len(ls) + 2 * m), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        if caja:
            d.rounded_rectangle((0, 0, im.width - 1, im.height - 1), int(18 * self.u), fill=caja)
        for i, l in enumerate(ls):
            d.text((w / 2, m + alto * (i + .5)), l, font=fu, fill=color, anchor="mm",
                   stroke_width=bor, stroke_fill="#0B0B0F")
        return im

    def imagen(self, ruta, encuadre, resaltar):
        """Devuelve el cuadro a doble tamaño (para mover sin temblor) y el foco."""
        W, H = self.W * 2, self.H * 2
        im = Image.open(ruta).convert("RGB")
        contener = encuadre == "contener"
        # Contenida deja libre la franja de arriba, donde va el rótulo.
        k = min(W * .9 / im.width, H * .76 / im.height) if contener else max(W / im.width, H / im.height)
        w, h = round(im.width * k), round(im.height * k)
        x, y = (W - w) // 2, (int(H * .57) - h // 2 if contener else (H - h) // 2)
        cuadro = Image.new("RGB", (W, H), self.fondo)
        cuadro.paste(im.resize((w, h), Image.LANCZOS), (x, y))
        foco = (.5, .5)
        if resaltar:
            rx, ry, rw, rh = resaltar
            g = int(10 * self.u)
            c = (x + rx * w - g, y + ry * h - g, x + (rx + rw) * w + g, y + (ry + rh) * h + g)
            masc = Image.new("L", (W, H), 85)
            ImageDraw.Draw(masc).rounded_rectangle(c, 24, fill=0)
            cuadro.paste(Image.new("RGB", (W, H), "black"), (0, 0), masc)
            ImageDraw.Draw(cuadro).rounded_rectangle(c, 24, outline=self.acento,
                                                     width=int(12 * self.u))
            foco = tuple(min(1, max(0, v)) for v in ((c[0] + c[2]) / 2 / W, (c[1] + c[3]) / 2 / H))
        return cuadro, foco

    def storyboard(self, i, e):
        im = Image.new("RGB", (self.W, self.H), self.fondo)
        d = ImageDraw.Draw(im)
        d.text((self.W / 2, self.H * .33), f"ESCENA {i}", font=self.f(40), fill=self.acento, anchor="mm")
        fu = self.f(38)
        ls = self.lineas(e.get("visual") or e.get("prompt_imagen") or "", fu, self.W * .74)[:7]
        for j, l in enumerate(ls):
            d.text((self.W / 2, self.H * .38 + j * 50 * self.u), l, font=fu, fill="#C9CDD8", anchor="mm")
        return im

    def titular(self, texto):
        """Rótulo sobrio para proyectos: franja clara con filo de color."""
        u, fu = self.u, self.f(46)
        ls = self.lineas(texto, fu, self.W * .8)
        w = int(max(fu.getlength(l) for l in ls) + 90 * u); h = int((len(ls) * 58 + 36) * u)
        im = Image.new("RGBA", (w, h), (255, 255, 255, 245))
        d = ImageDraw.Draw(im)
        d.rectangle((0, 0, int(12 * u), h), fill=self.acento)
        for i, l in enumerate(ls):
            d.text((48 * u, (18 + 29 + i * 58) * u), l, font=fu, fill="#14161C", anchor="lm")
        return im

    def tarjeta(self, t):
        """Portada o cierre: título, subtítulo y lista opcional."""
        W, H, u = self.W, self.H, self.u
        im = Image.new("RGB", (W, H), self.fondo)
        d = ImageDraw.Draw(im)
        x = W * .1
        bloques = [(l, 88, "white", 104) for l in self.lineas(t["titulo"], self.f(88), W * .8)]
        if t.get("subtitulo"):
            bloques += [("", 20, "white", 26)]
            bloques += [(l, 44, "#C3C9D6", 60) for l in self.lineas(t["subtitulo"], self.f(44), W * .8)]
        for p in t.get("puntos", []):
            bloques += [("", 20, "white", 24)]
            bloques += [(l, 46, "white", 60) for l in self.lineas(p, self.f(46), W * .8)]
        y = (H - sum(b[3] for b in bloques) * u) / 2
        d.rectangle((x, y - 50 * u, x + 120 * u, y - 38 * u), fill=self.acento)
        for l, px, c, a in bloques:
            d.text((x, y + a * u / 2), l, font=self.f(px), fill=c, anchor="lm"); y += a * u
        return im

    def terminal(self, c):
        """Ventana de terminal; las líneas que empiezan con $ son lo que se escribe."""
        W, H, u = self.W, self.H, self.u
        ruta = next((f for f in MONO if Path(f).exists()), self.ruta)
        lineas = c["lineas"]
        im = Image.new("RGB", (W, H), self.fondo)
        d = ImageDraw.Draw(im)
        x0, x1 = W * .07, W * .93
        for px in range(46, 19, -2):
            fu = ImageFont.truetype(ruta, int(px * u))
            if max(map(fu.getlength, lineas)) <= x1 - x0 - 100 * u:
                break
        paso = px * 1.6 * u
        alto = paso * len(lineas) + 150 * u
        y0 = H * .55 - alto / 2
        d.rounded_rectangle((x0, y0, x1, y0 + alto), int(20 * u), fill="#0B0E14", outline="#3A4358", width=int(3 * u))
        for i, col in enumerate(("#FF5F57", "#FEBC2E", "#28C840")):
            d.ellipse((x0 + (36 + i * 40) * u, y0 + 28 * u, x0 + (60 + i * 40) * u, y0 + 52 * u), fill=col)
        for i, l in enumerate(lineas):
            d.text((x0 + 50 * u, y0 + 100 * u + paso * (i + .5)), l, font=fu, anchor="lm",
                   fill="white" if l.startswith("$") else "#93A0B8")
        return im

    def decision(self, dec):
        """Dos cajas A y B, apiladas en vertical o lado a lado en horizontal."""
        W, H, u = self.W, self.H, self.u
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        if H > W:
            w, h = int(W * .74), int(H * .13)
            cajas = [(int(W * .11), int(H * .28)), (int(W * .11), int(H * .28) + h + int(36 * u))]
        else:
            w, h = int(W * .4), int(H * .26)
            cajas = [(int(W * .07), int(H * .4)), (int(W * .53), int(H * .4))]
        for (x, y), letra, col, tinta in zip(cajas, "AB", (self.acento, "#FFFFFF"), ("#14161C",) * 2):
            d.rounded_rectangle((x, y, x + w, y + h), int(28 * u), fill=col)
            d.text((x + 95 * u, y + h / 2), letra, font=self.f(130), fill=tinta, anchor="mm")
            for px in range(62, 25, -4):  # achica la letra hasta que quepa en la caja
                fu = self.f(px)
                ls = self.lineas(dec[letra.lower()], fu, w - 230 * u)
                if len(ls) * px * 1.16 * u <= h * .85 and max(map(fu.getlength, ls)) <= w - 220 * u:
                    break
            for j, l in enumerate(ls):
                d.text((x + 190 * u, y + h / 2 + (j - (len(ls) - 1) / 2) * px * 1.16 * u), l,
                       font=fu, fill=tinta, anchor="lm")
        return im


def agrupar(palabras, maxp=4, maxc=20):
    """Parte una frase en grupos parejos, sin cortar tras "la", "del", "y"... ni dejar palabras solas."""
    n = len(palabras)
    mejor = [(0, 0)] + [(float("inf"), 0)] * n
    for j in range(1, n + 1):
        for i in range(max(0, j - maxp), j):
            g = " ".join(palabras[i:j])
            if len(g) > maxc and j - i > 1:
                continue
            c = mejor[i][0] + (maxc * .75 - len(g)) ** 2 / 10
            fin = palabras[j - 1]
            if j < n:
                c += 25 if len(fin) <= 3 and fin.isalpha() else -8 if fin[-1] in ",;:" else 0
            if j - i == 1 and len(g) < 9 and n > 1:
                c += 20
            if c < mejor[j][0]:
                mejor[j] = (c, i)
    out, j = [], n
    while j:
        i = mejor[j][1]; out.append(" ".join(palabras[i:j])); j = i
    return out[::-1]


def trozos(texto, ini, dur, maxp=4):
    """Reparte el texto en grupos de hasta maxp palabras; el tiempo va según su largo y las pausas."""
    grupos = []
    for frase in re.split(r"(?<=[.!?…])\s+", texto.strip()):
        grupos += agrupar(frase.split(), maxp)
    pesos = [len(g) + (2 if maxp == 1 else 0) + (6 if g[-1] in ".!?…:" else 3 if g[-1] in ",;" else 0) for g in grupos]
    k, t, out = dur / max(1, sum(pesos)), ini, []
    for g, p in zip(grupos, pesos):
        out.append((g, t, t + p * k)); t += p * k
    return out


# ---------- escena ----------
def tiempos(e, voz, maxp=4):
    """Cuadros de la escena y subtítulos con sus tiempos."""
    dvoz = duracion(voz) if voz else 0
    if voz is None and e.get("narracion"):
        dvoz = len(e["narracion"].split()) / PALABRAS_POR_SEGUNDO
    n = max(1, round(max(float(e.get("duracion", 0)), dvoz + float(e.get("pausa", PAUSA))) * FPS))
    return n, trozos(e["narracion"], 0, dvoz, maxp) if e.get("narracion") else []


def lleva_subtitulos(plan, e):
    # En la decisión no hay subtítulos: las opciones ya se leen y así cabe el personaje.
    return plan.get("subtitulos", plan.get("tipo") != "didactico") and not e.get("decision")


def audio_escena(i, e, voz, dur, base, tmp, sonidos):
    """Voz, efecto y sonido del clip, con la duración exacta de la escena."""
    ent, fil, pistas = [], [], []
    def pista(args, vol):
        k = len(pistas)
        ent.extend(args)
        fil.append(f"[{k}:a]aresample={SR},aformat=channel_layouts=stereo,volume={vol}[a{k}]")
        pistas.append(f"[a{k}]")
    pista(["-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=stereo"], 1)
    if voz:
        pista(["-i", voz], 1)
    if e.get("sfx"):
        pista(["-i", sonidos.get(e["sfx"]) or base / e["sfx"]], e.get("volumen_sfx", .5))
    if e.get("clip") and e.get("volumen_clip"):
        pista(["-ss", e.get("recorte_inicio", .3), "-i", base / e["clip"]], e["volumen_clip"])
    fil.append("".join(pistas) + f"amix=inputs={len(pistas)}:normalize=0:duration=first[a]")
    wav = tmp / f"audio{i:03}.wav"
    ff(*ent, "-filter_complex", ";".join(fil), "-map", "[a]", "-t", dur, "-c:a", "pcm_s16le", wav)
    return wav


def con_remotion(plan, base, tmp, dib, cuadros, subs, salida, fotos=None):
    esc = []
    for e, n, sb in zip(plan["escenas"], cuadros, subs):
        x = {k: e[k] for k in ("narracion", "texto", "texto_desde", "texto_hasta", "decision", "resaltar", "tarjeta", "comando", "animacion",
                               "remotion", "lottie", "clip", "imagen") if e.get(k)}
        x.update(frames=n, golpes=e.get("golpes", []), subs=[{"texto": g, "a": a, "b": b} for g, a, b in sb] if lleva_subtitulos(plan, e) else [],
                 transicion=e.get("transicion", "corte"), recorte=float(e.get("recorte_inicio", .3)),
                 encuadre=e.get("encuadre", "llenar"), movimiento=e.get("movimiento", "acercar"),
                 visual=e.get("visual") or e.get("prompt_imagen") or "")
        if e.get("imagen"):
            x["ancho"], x["alto"] = Image.open(base / e["imagen"]).size
        esc.append(x)
    motor_remotion.dibujar({"W": dib.W, "H": dib.H, "fps": FPS, "pro": dib.pro, "acento": dib.acento,
                            "fondo": dib.fondo, "titulares": plan.get("titulares", "etiqueta"),
                            "subtitulos": plan["subtitulos"] if plan.get("subtitulos") in ("palabra", "caja") else "grupos", "escenas": esc}, base, tmp, salida, fotos)


def hacer_escena(i, e, n, subs, plan, base, tmp, dib):
    """Motor sencillo: un tramo de video sin audio, hecho con ffmpeg y Pillow."""
    W, H, dur = dib.W, dib.H, n / FPS
    ent, fil = [], []
    if e.get("clip") or e.get("animacion"):
        if e.get("clip"):
            clip, rec = base / e["clip"], float(e.get("recorte_inicio", .3))
        else:
            clip, rec = tmp / f"anim{i}.mp4", 0
            animar(e["animacion"], base, dur, W, H, clip, e.get("golpes", ()))
        ent += ["-ss", rec, "-i", clip]
        fil.append(f"[0:v]fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,"
                   f"crop={W}:{H},tpad=stop_mode=clone:stop_duration={dur},setsar=1[v0]")
    else:
        if e.get("imagen"):
            im, (fx, fy) = dib.imagen(base / e["imagen"], e.get("encuadre", "llenar"), e.get("resaltar"))
            mov = e.get("movimiento", "acercar")
        elif e.get("tarjeta"):
            im, (fx, fy), mov = dib.tarjeta(e["tarjeta"]), (.5, .5), "fijo"
        elif e.get("comando"):
            im, (fx, fy), mov = dib.terminal(e["comando"]), (.5, .5), "fijo"
        else:
            im, (fx, fy), mov = dib.storyboard(i, e), (.5, .5), "fijo"
        png = tmp / f"base{i}.png"
        im.save(png, compress_level=1)
        ent += ["-i", png]
        p, zm = f"on/{n}", .05 if e.get("encuadre") == "contener" else .14
        z, x, y = {
            "acercar": (f"1+{zm}*{p}", fx, fy), "alejar": (f"{1+zm}-{zm}*{p}", fx, fy),
            "izquierda": (f"{1+zm}", f"(1-{p})", .5), "derecha": (f"{1+zm}", p, .5),
            "fijo": ("1", 0, 0)}[mov]
        fil.append(f"[0:v]zoompan=z='{z}':x='(iw-iw/zoom)*{x}':y='(ih-ih/zoom)*{y}'"
                   f":d={n}:s={W}x{H}:fps={FPS},setsar=1[v0]")

    capas = []  # (imagen, x, y, inicio, fin)
    def centro(im, cy, a=0.0, b=dur + 1):
        capas.append((im, (W - im.width) // 2, int(H * cy - im.height / 2), a, b))
    vert = H >= W
    desde, hasta = float(e.get("texto_desde", 0)), float(e.get("texto_hasta", dur + 1))
    if e.get("decision"):
        capas.append((dib.decision(e["decision"]), 0, 0, 0, dur + 1))
    if e.get("texto") and dib.pro:
        capas.append((dib.titular(e["texto"]), int(W * .05), int(H * (.08 if vert else .05)), desde, hasta))
    elif e.get("texto"):
        centro(dib.rotulo(e["texto"], 84 if vert else 64, W * .8, color="#14161C", caja=dib.acento),
               .2 if vert else .1, desde, hasta)
    una = plan.get("subtitulos") == "palabra"
    if lleva_subtitulos(plan, e):
        for g, a, b in subs:
            centro(dib.rotulo(g.upper() if una else g, 120 if una else 78 if vert else 58, W * .84), .7 if vert else .9, a, b)

    ult = "v0"
    for j, (im, x, y, a, b) in enumerate(capas, 1):
        png = tmp / f"capa{i}_{j}.png"
        im.save(png, compress_level=1)
        ent += ["-i", png]
        fil.append(f"[{ult}][{j}:v]overlay={x}:{y}:enable='gte(t,{a:.3f})*lt(t,{b:.3f})'[v{j}]")
        ult = f"v{j}"
    k = len(capas) + 1
    if e.get("decision"):  # barra de cuenta regresiva
        ent += ["-f", "lavfi", "-i", f"color=c={dib.acento.replace('#', '0x')}:s={W}x{int(18*dib.u)}:r={FPS}"]
        fil.append(f"[{ult}][{k}:v]overlay=x='-W*t/{dur}':y={int(H*.258) if vert else int(H*.36)}:shortest=1[vb]")
        ult = "vb"
    seg = tmp / f"seg{i:03}.mp4"
    ff(*ent, "-filter_complex", ";".join(fil), "-map", f"[{ult}]", "-t", dur, "-c:v", "libx264",
       "-preset", "veryfast", "-crf", 16, "-pix_fmt", "yuv420p", "-r", FPS, seg)
    return seg


def con_sencillo(plan, base, tmp, dib, cuadros, subs, salida):
    if any(e.get("remotion") or e.get("lottie") for e in plan["escenas"]):
        salir("hay escenas hechas en Remotion o Lottie y ese motor no está disponible")
    with ThreadPoolExecutor(max(2, (os.cpu_count() or 2) - 1)) as ex:
        segs = list(ex.map(lambda t: hacer_escena(t[0], *t[1], plan, base, tmp, dib),
                           enumerate(zip(plan["escenas"], cuadros, subs), 1)))
    lista = tmp / "video.txt"
    lista.write_text("".join(f"file '{x.name}'\n" for x in segs))
    ff("-f", "concat", "-i", lista, "-c", "copy", salida)


def al_ritmo(plan, cuadros, voces, musica):
    """Lleva los cortes al golpe de la música y le dice a cada escena cuándo suenan los suyos."""
    try:
        m = ritmo.medir(musica)
    except RuntimeError as ex:
        salir(str(ex))
    print(f"música a {m['bpm']:.0f} golpes por minuto; los cortes van al golpe")
    if not m["claro"]:
        print("aviso: el golpe de esta música casi no se nota; escucha si los cortes se sienten a tiempo")
    g = ritmo.repetir(m, duracion(musica), sum(cuadros) / FPS * 1.5 + 5)["golpes"]
    hablan = [bool(v or e.get("narracion")) for e, v in zip(plan["escenas"], voces)]
    nuevos, t0 = ritmo.ajustar(cuadros, FPS, g, hablan), 0
    for e, n in zip(plan["escenas"], nuevos):
        e["golpes"] = [round(x - t0, 3) for x in g if t0 - .02 <= x < t0 + n / FPS - .02]
        t0 += n / FPS
    return nuevos


def hoja(plan, base, tmp, dib, cuadros, subs, salida):
    """Una imagen de cada escena, ya avanzada, juntas y numeradas."""
    esc, momentos, ini = plan["escenas"], [], 0
    for n in cuadros:
        momentos.append(ini + min(n - 1, int(n * .7))); ini += n
    fotos = [tmp / f"foto{i:03}.png" for i in range(1, len(esc) + 1)]
    hecho = False
    if plan.get("motor", "auto") != "sencillo":
        try:
            con_remotion(plan, base, tmp, dib, cuadros, subs, None, list(zip(momentos, fotos))); hecho = True
        except motor_remotion.SinRemotion as ex:
            print(f"aviso: sin Remotion ({ex}); uso el motor sencillo")
        except RuntimeError as ex:
            salir(f"Remotion falló:\n{ex}")
    if not hecho:
        mudo = tmp / "mudo.mp4"
        con_sencillo(plan, base, tmp, dib, cuadros, subs, mudo)
        for m, f in zip(momentos, fotos):
            ff("-ss", m / FPS, "-i", mudo, "-frames:v", 1, f)
    col = min(len(esc), 3 if dib.W > dib.H else 5)
    w = 620 if dib.W > dib.H else 360
    h, pie, m = round(w * dib.H / dib.W), 92, 24
    im = Image.new("RGB", (col * (w + m) + m, -(-len(esc) // col) * (h + pie + m) + m), "#F4F2EE")
    d = ImageDraw.Draw(im)
    fu, fp = ImageFont.truetype(dib.ruta, 24), ImageFont.truetype(dib.ruta, 19)
    t0 = 0
    for i, (e, n, f) in enumerate(zip(esc, cuadros, fotos)):
        x, y = m + i % col * (w + m), m + i // col * (h + pie + m)
        im.paste(Image.open(f).convert("RGB").resize((w, h), Image.LANCZOS), (x, y))
        d.text((x, y + h + 10), f"{i + 1}   {t0:.1f} a {t0 + n / FPS:.1f} s", font=fu, fill="#14161C")
        pal, dos = dib.lineas(e.get("narracion") or e.get("visual") or "", fp, w), []
        dos = pal[:2] if len(pal) < 3 else [pal[0], pal[1].rstrip(" .,") + "..."]
        for j, l in enumerate(dos):
            d.text((x, y + h + 42 + j * 24), l, font=fp, fill="#5A5F6B")
        t0 += n / FPS
    salida.parent.mkdir(parents=True, exist_ok=True)
    im.save(salida)
    print(f"hoja: {salida}")


def srt(t):
    ms = round(t * 1000)
    return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("plan"); ap.add_argument("-o", "--salida", default="video.mp4")
    ap.add_argument("--revisar", action="store_true"); ap.add_argument("--prompts")
    ap.add_argument("--guion"); ap.add_argument("--hoja")
    a = ap.parse_args()
    ruta = Path(a.plan).resolve(); base = ruta.parent
    try:
        plan = json.loads(ruta.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as ex:
        salir(f"no se pudo leer el plan: {ex}")
    err, av = revisar(plan, base)
    for x in av:
        print("aviso:", x)
    if err:
        salir("\n  " + "\n  ".join(err))
    pal = sum(len(e.get("narracion", "").split()) for e in plan["escenas"])
    est = estimar(plan)
    print(f"{len(plan['escenas'])} escenas, {pal} palabras, video de unos {est:.0f} s")
    comparar_duracion(plan, est, "el guion da unos")
    if a.prompts:
        exportar_prompts(plan, a.prompts); print("prompts en", a.prompts)
    if a.guion:
        Path(a.guion).write_text("\n\n".join(e["narracion"] for e in plan["escenas"] if e.get("narracion")),
                                 encoding="utf-8")
        print("guion en", a.guion)
    if a.revisar or a.prompts or a.guion:
        return
    if not shutil.which("ffmpeg"):
        salir("falta ffmpeg")

    dib = Dibujo(plan)
    salida = Path(a.salida).resolve(); salida.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        tmp, sonidos = Path(td), {}
        for s in {e.get("sfx") for e in plan["escenas"]} & SFX | {plan.get("musica")} & MUSICA:
            sonidos[s] = tmp / f"{s}.wav"; sintetizar(s, sonidos[s])
        # La hoja se aprueba antes de gastar en la voz: ahí los tiempos son estimados.
        voces = [None] * len(plan["escenas"]) if a.hoja else preparar_voces(plan, base, tmp)
        if not a.hoja:
            comprobar_voces(plan, voces)
        try:
            motores_extra.convertir(plan, base, dib.W, dib.H, FPS, dib.fondo, tmp)
        except (motores_extra.NoDisponible, RuntimeError) as ex:
            salir(str(ex))
        cuadros, subs = zip(*(tiempos(e, v, 1 if plan.get("subtitulos") == "palabra" else 4) for e, v in zip(plan["escenas"], voces)))
        if plan.get("al_ritmo"):
            cuadros = al_ritmo(plan, cuadros, voces, sonidos.get(plan["musica"]) or base / plan["musica"])
        if a.hoja:
            return hoja(plan, base, tmp, dib, cuadros, subs, Path(a.hoja).resolve())
        durs = [n / FPS for n in cuadros]
        for i, (e, d) in enumerate(zip(plan["escenas"], durs), 1):
            util = duracion(base / e["clip"]) - float(e.get("recorte_inicio", .3)) if e.get("clip") else d
            if util < d - .05:
                print(f"aviso: el clip de la escena {i} dura {util:.1f} s útiles y se necesitan {d:.1f} s; "
                      "el último cuadro queda congelado")
        total = sum(durs)
        mudo, hecho = tmp / "mudo.mp4", False
        if plan.get("motor", "auto") != "sencillo":
            try:
                con_remotion(plan, base, tmp, dib, cuadros, subs, mudo); hecho = True
            except motor_remotion.SinRemotion as ex:
                if plan.get("motor") == "remotion":
                    salir(f"Remotion no está disponible: {ex}")
                print(f"aviso: sin Remotion ({ex}); uso el motor sencillo")
            except RuntimeError as ex:
                salir(f"Remotion falló:\n{ex}")
        if not hecho:
            con_sencillo(plan, base, tmp, dib, cuadros, subs, mudo)
        lista = tmp / "audio.txt"
        lista.write_text("".join(f"file '{audio_escena(i, e, v, d, base, tmp, sonidos).name}'\n" for i, (e, v, d)
                                 in enumerate(zip(plan["escenas"], voces, durs), 1)))
        ent = ["-f", "concat", "-i", lista]
        if plan.get("musica"):
            mus = sonidos.get(plan["musica"]) or base / plan["musica"]
            ent += ["-stream_loop", -1, "-i", mus]
            # La música baja sola cuando hay voz.
            fil = (f"[0:a]asplit[v][k];[1:a]aresample={SR},aformat=channel_layouts=stereo,"
                   f"volume={plan.get('volumen_musica', .22)}[m];"
                   "[m][k]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=350[md];"
                   "[v][md]amix=inputs=2:normalize=0:duration=first,")
        else:
            fil = "[0:a]"
        # Nivelar un video totalmente mudo produce valores inválidos; en ese caso se deja igual.
        suena = plan.get("musica") or any(voces) or any(e.get("sfx") or e.get("volumen_clip") for e in plan["escenas"])
        fil += (f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample={SR}" if suena else "anull") + "[a]"
        n = ent.count("-i")
        ff(*ent, "-i", mudo, "-filter_complex", fil, "-map", f"{n}:v", "-map", "[a]", "-t", total, "-c:v", "libx264",
           "-preset", "medium", "-crf", 20, "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
           "-movflags", "+faststart", salida)
        t0, num, out = 0, 0, []
        for d, sb in zip(durs, subs):
            for g, x, y in sb:
                num += 1; out.append(f"{num}\n{srt(t0+x)} --> {srt(t0+y)}\n{g}\n")
            t0 += d
        if out:
            salida.with_suffix(".srt").write_text("\n".join(out), encoding="utf-8")
    print(f"listo: {salida} ({total:.1f} s)")
    comparar_duracion(plan, total, "el video dura")
    t0 = 0
    for i, d in enumerate(durs, 1):
        nota = "  <- plano largo, divídelo o agrega un cambio visual" \
            if d > 6 and plan.get("tipo") != "didactico" else ""
        print(f"  escena {i}: {t0:5.1f} a {t0+d:5.1f} s{nota}"); t0 += d


if __name__ == "__main__":
    main()
