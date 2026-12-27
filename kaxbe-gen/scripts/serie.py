#!/usr/bin/env python3
"""Crea la carpeta de una serie de historias y dice en qué paso va.

Uso:
  python serie.py crear "Foco" --tipo partes [--en carpeta]   crea la serie y su primera pieza
  python serie.py estado foco                                 qué hay hecho y qué sigue
  python serie.py nueva foco                                  crea la siguiente parte, ráfaga o episodio

Nunca borra ni reemplaza archivos que ya existen.
"""
import argparse, re, sys, unicodedata
from pathlib import Path

PIEZA = {"partes": "parte", "rafaga": "rafaga", "tema": "episodio"}
RESERVADAS = {"personajes", "anuncios", "marcas", "didacticos"}  # carpetas de videos/ que no son series
# Una línea "Campo: valor" sin valor cuenta como pendiente.
FICHA = """# Ficha del personaje

Nombre:
Quién es:
Quiere:
Le cuesta:
Regla que nunca rompe:
Gesto:
Frase propia:
Voz: Puck
Descripción fija (inglés, 25 a 40 palabras):
Archivos:
Aprobado: no

## Expresiones
Calma, susto y alegría.

## Reparto
"""
SERIE = """# Serie: {nombre}

Tipo: {tipo}
Formato:
Duración por video:
Estilo y ánimo:
Regla del mundo:
Trama:
Secreto:
Final:

## Partes
| Parte | Qué pasa | Decisión A / B | Ganó | Consecuencia que se conserva |
|---|---|---|---|---|

## Hechos que no cambian
"""
GUION = """# {titulo}

Aprobado: no

| Escena | Segundos | Se ve | Se oye | Texto en pantalla |
|---|---|---|---|---|
"""


def salir(m):
    sys.exit("ERROR: " + m)


def leer(p):
    return p.read_text(encoding="utf-8") if p.exists() else ""


def campo(texto, nombre):
    m = re.search(rf"^{re.escape(nombre)}[^:\n]*:[ \t]*(.*)$", texto, re.M)
    return m.group(1).strip() if m else ""


def escribir(p, texto):
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(texto, encoding="utf-8")


def filas(texto):
    """Filas de la tabla de partes: {número: celdas}."""
    out = {}
    for l in texto.splitlines():
        c = [x.strip() for x in l.strip().strip("|").split("|")]
        if l.strip().startswith("|") and c[0].isdigit():
            out[int(c[0])] = c + [""] * (5 - len(c))
    return out


def abrir(ruta):
    raiz = Path(ruta)
    texto = leer(raiz / "serie.md")
    if not texto:
        salir(f"no hay serie.md en '{raiz}'. Crea la serie con: serie.py crear \"Nombre\"")
    tipo = campo(texto, "Tipo")
    if tipo not in PIEZA:
        salir(f"en serie.md, Tipo debe ser uno de {sorted(PIEZA)}")
    pre = PIEZA[tipo]
    nums = sorted(int(d.name.split("-")[-1]) for d in raiz.iterdir()
                  if d.is_dir() and re.fullmatch(rf"{pre}-\d+", d.name))
    return raiz, texto, tipo, pre, nums


def crear_pieza(raiz, pre, n):
    d = raiz / f"{pre}-{n}"
    escribir(d / "guion.md", GUION.format(titulo=f"{pre.capitalize()} {n}"))
    return d


def cmd_crear(a):
    limpio = unicodedata.normalize("NFKD", a.nombre).encode("ascii", "ignore").decode().lower()
    raiz = Path(a.en) / (re.sub(r"[^a-z0-9]+", "-", limpio).strip("-") or "mi-serie")
    if raiz.name in RESERVADAS:
        salir(f"'{raiz.name}' es una carpeta reservada; ponle otro nombre a la serie")
    if (raiz / "serie.md").exists():
        salir(f"la serie ya existe en {raiz}. Mira cómo va con: serie.py estado {raiz}")
    (raiz / "ejemplos").mkdir(parents=True, exist_ok=True)
    escribir(raiz / "personaje" / "ficha.md", FICHA)
    escribir(raiz / "serie.md", SERIE.format(nombre=a.nombre, tipo=a.tipo))
    crear_pieza(raiz, PIEZA[a.tipo], 1)
    print("creada:", raiz)
    mostrar(raiz)


def cmd_nueva(a):
    raiz, texto, tipo, pre, nums = abrir(a.carpeta)
    ult = nums[-1] if nums else 0
    if ult and not (raiz / f"{pre}-{ult}" / "video.mp4").exists():
        salir(f"{pre}-{ult} todavía no tiene video.mp4; termínala antes de abrir otra")
    if tipo == "partes" and ult:
        f = filas(texto).get(ult)
        if not f or f[3].upper() not in ("A", "B"):
            salir(f"falta anotar en serie.md qué ganó en la parte {ult}: escribe A o B en la columna Ganó")
    print("creada:", crear_pieza(raiz, pre, ult + 1))
    mostrar(raiz)


def mostrar(ruta):
    raiz, texto, tipo, pre, nums = abrir(ruta)
    print(f"\nSerie {raiz.name} ({tipo})")
    ej = [f.relative_to(raiz / "ejemplos").as_posix() for f in (raiz / "ejemplos").rglob("*")
          if f.is_file() and not f.name.startswith(".") and f.name != "referencias.md"] \
        if (raiz / "ejemplos").is_dir() else []
    notas = leer(raiz / "ejemplos" / "referencias.md")
    nuevos = [f for f in ej if f not in notas]
    print(f"  ejemplos: {len(ej)}, sin leer: {', '.join(nuevos[:8]) or 'ninguno'}")
    ficha = leer(raiz / "personaje" / "ficha.md")
    aprobado = campo(ficha, "Aprobado").lower().startswith("s")
    print(f"  personaje: {campo(ficha, 'Nombre') or 'sin definir'}{' (aprobado)' if aprobado else ''}")

    sigue = None
    if nuevos:
        sigue = "leer los ejemplos nuevos y anotarlos en ejemplos/referencias.md con su nombre de archivo"
    elif not campo(ficha, "Nombre"):
        sigue = "proponer tres ideas con personaje y llenar personaje/ficha.md con la elegida"
    elif not campo(texto, "Trama"):
        sigue = "escribir la trama en serie.md" + (", con el secreto, el final y las decisiones" if tipo == "partes" else "")
    elif tipo == "partes" and not campo(texto, "Final"):
        sigue = "definir el final en serie.md antes de escribir la primera parte"
    tabla = filas(texto)
    for n in nums:
        d = raiz / f"{pre}-{n}"
        g = leer(d / "guion.md")
        escrito = bool(re.search(r"^\|\s*\d+\s*\|", g, re.M))
        ok = campo(g, "Aprobado").lower().startswith("s")
        plan, video = (d / "plan.json").exists(), (d / "video.mp4").exists()
        wavs = [w.name for w in d.glob("*.wav")]
        gano = tabla.get(n, [""] * 5)[3].upper()
        print(f"  {d.name}: guion {'aprobado' if ok else 'escrito' if escrito else 'vacío'}, "
              f"plan {'sí' if plan else 'no'}, video {'sí' if video else 'no'}"
              + (f", audio {', '.join(wavs)}" if wavs else "")
              + (f", ganó {gano}" if gano in ("A", "B") else ""))
        if sigue:
            continue
        if video:
            if tipo == "partes" and n not in tabla:
                sigue = f"anotar la parte {n} en la tabla de serie.md"
            continue
        sigue = (f"escribir el guion en {d.name}/guion.md" if not escrito else
                 f"enseñar el guion de {d.name} y, con el visto bueno, poner Aprobado: sí" if not ok else
                 "aprobar el personaje con una imagen y poner Aprobado: sí en la ficha" if not aprobado else
                 f"dibujar las escenas y crear {d.name}/plan.json" if not plan else
                 f"generar {d.name}/video.mp4")
    if not sigue:
        ult = nums[-1] if nums else 0
        if tipo == "partes" and ult and tabla[ult][3].upper() not in ("A", "B"):
            fin = not tabla[ult][2] or tabla[ult][2] == "-"
            sigue = "nada, la serie terminó" if fin else f"saber qué ganó en la parte {ult}, A o B, y anotarlo en serie.md"
        else:
            sigue = f"crear la siguiente con: serie.py nueva {raiz}"
    print("Sigue:", sigue)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("crear"); c.add_argument("nombre")
    c.add_argument("--tipo", choices=sorted(PIEZA), default="partes"); c.add_argument("--en", default=".")
    for n in ("estado", "nueva"):
        sub.add_parser(n).add_argument("carpeta")
    a = ap.parse_args()
    {"crear": cmd_crear, "nueva": cmd_nueva, "estado": lambda a: mostrar(a.carpeta)}[a.cmd](a)


if __name__ == "__main__":
    main()
