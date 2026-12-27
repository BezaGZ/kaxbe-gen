"""Mide el golpe de una canción, sin instalar nada aparte de ffmpeg.

  python ritmo.py musica.mp3        dice a qué velocidad va y dónde caen los golpes fuertes

render.py lo usa cuando el plan lleva "al_ritmo": true.
"""
import array, bisect, math, subprocess, sys

HZ, PASO = 11025, 110  # una medida cada centésima de segundo, más o menos
SEG = PASO / HZ


def energia(ruta, filtro):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ruta), "-af", filtro, "-ac", "1", "-ar", str(HZ),
                        "-f", "s16le", "-"], capture_output=True)
    if r.returncode:
        raise RuntimeError(f"no se pudo leer la música: {r.stderr.decode(errors='replace')[-300:]}")
    m = array.array("h", r.stdout[:len(r.stdout) // 2 * 2])
    return [math.log1p(sum(x * x for x in m[i:i + PASO]) / PASO / 1e3) for i in range(0, len(m) - PASO, PASO)]


def ataques(e):
    """Cuánto sube el sonido en cada medida: ahí empieza una nota o un golpe."""
    s = [0.0, 0.0] + [max(0.0, e[i] - e[i - 2]) for i in range(2, len(e))]
    media = sum(s) / max(1, len(s)) or 1
    return [x / media for x in s]


def medir(ruta):
    """Devuelve {"bpm", "golpes", "fuertes", "claro", "duracion"}; los tiempos van en segundos."""
    grave, todo = energia(ruta, "lowpass=f=150"), energia(ruta, "highpass=f=150")
    if len(todo) * SEG < 4:
        raise RuntimeError("la música dura menos de 4 segundos; no alcanza para medir el ritmo")
    ag = ataques(grave)
    s = [a + b for a, b in zip(ag, ataques(todo))]
    n = len(s)
    # La velocidad es la separación con la que más se repiten los ataques.
    def parecido(sep):
        i, f = int(sep), sep - int(sep)
        return sum(s[k] * (s[k + i] * (1 - f) + s[k + i + 1] * f) for k in range(0, n - i - 1)) / (n - i - 1)
    def nota(bpm):
        sep = 60 / bpm / SEG
        multiplos = [parecido(sep * k) for k in (1, 2, 4) if sep * k < n / 2]
        return sum(multiplos) / len(multiplos) * math.exp(-.5 * (math.log2(bpm / 115) / .8) ** 2)
    bpm = max(range(66, 181, 2), key=nota)
    bpm = max((bpm + d / 5 for d in range(-10, 11)), key=nota)
    sep = 60 / bpm / SEG
    # Se elige la cadena de golpes que cae sobre ataques sin alejarse de esa velocidad.
    suma, antes = s[:], [-1] * n
    lejos, cerca = round(sep * 1.5), max(1, round(sep * .6))
    castigo = {d: 30 * math.log(d / sep) ** 2 * 3 for d in range(cerca, lejos + 1)}
    for i in range(cerca, n):
        mejor = max(((suma[i - d] - castigo[d], i - d) for d in range(cerca, min(lejos, i) + 1)), default=None)
        if mejor and mejor[0] > 0:
            suma[i] += mejor[0]; antes[i] = mejor[1]
    i = max(range(max(0, n - round(sep) - 1), n), key=lambda k: suma[k])
    g = []
    while i >= 0:
        g.append(i); i = antes[i]
    g.reverse()
    cerca_de = lambda serie, k: max(serie[max(0, k - 2):k + 4])
    # El primer tiempo del compás suele llevar el bajo o el bombo más fuerte.
    fase = max(range(4), key=lambda f: sum(cerca_de(ag, k) + .3 * cerca_de(s, k) for k in g[f::4]) / max(1, len(g[f::4])))
    en_golpe = sum(cerca_de(s, k) for k in g) / max(1, len(g))
    golpes = [round(k * SEG, 3) for k in g]
    return {"bpm": round(bpm, 1), "golpes": golpes, "fuertes": golpes[fase::4],
            "claro": en_golpe > 2.5, "duracion": round(n * SEG, 3)}


def repetir(m, largo, total):
    """Los golpes de una canción que se repite hasta llenar el video."""
    veces = range(math.ceil(total / largo) + 1)
    return {k: [round(g + v * largo, 3) for v in veces for g in m[k] if g < largo] for k in ("golpes", "fuertes")}


def ajustar(cuadros, fps, golpes, con_voz):
    """Mueve cada corte al golpe más cercano. Nunca acorta una escena con voz."""
    ini, res = 0, []
    for n, voz in zip(cuadros, con_voz):
        fin = (ini + n) / fps
        j = bisect.bisect_left(golpes, fin - .5 / fps)
        op = [golpes[j]] if j < len(golpes) else []
        if not voz and j and golpes[j - 1] > (ini + n * .6) / fps:
            op.append(golpes[j - 1])
        corte = round(min(op, key=lambda x: abs(x - fin)) * fps) if op else ini + n
        res.append(max(1, corte - ini)); ini += res[-1]
    return res


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        r = medir(sys.argv[1])
    except RuntimeError as ex:
        sys.exit(f"ERROR: {ex}")
    print(f"{r['bpm']:.0f} golpes por minuto, uno cada {60 / r['bpm']:.2f} s; dura {r['duracion']:.1f} s")
    if not r["claro"]:
        print("aviso: el golpe casi no se nota; los cortes pueden no sentirse con la música")
    print("fuertes:", " ".join(f"{x:.2f}" for x in r["fuertes"]))
