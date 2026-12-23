#!/usr/bin/env python3
"""Prepara un manual en PDF para dividirlo en videos.

Uso: python leer_manual.py manual.pdf carpeta_salida [--paginas 12,15-18]

Crea resumen.md (capítulos o páginas, con palabras y capturas), paginas.md
(detalle por página, solo en manuales de más de 100) y texto.md (texto con
marcas de página). Con --paginas guarda además esas páginas como PNG y recorta
sus capturas (captura_PAGINA_N.png). Requiere pdfplumber y pypdf.
"""
import argparse
from pathlib import Path
import pdfplumber
from pypdf import PdfReader


def rango(s):
    out = []
    for p in s.split(","):
        a, _, b = p.partition("-")
        out += range(int(a), int(b or a) + 1)
    return out


def indice(lector):
    filas = []
    def rec(items, nivel):
        for it in items:
            if isinstance(it, list):
                rec(it, nivel + 1)
            else:
                try:
                    pag = lector.get_destination_page_number(it) + 1
                except Exception:
                    pag = "?"
                filas.append((nivel, str(it.title).strip(), pag))
    rec(lector.outline, 0)
    return filas


def capturas(p):
    """Imágenes con tamaño de captura; se ignoran logotipos e iconos."""
    return [i for i in p.images if i["width"] * i["height"] > .02 * p.width * p.height]


def guardar(p, n, out):
    p.to_image(resolution=200).save(out / f"pagina_{n:03}.png")
    x0, y0, x1, y1 = p.bbox
    for k, i in enumerate(capturas(p), 1):
        c = (max(x0, i["x0"]), max(y0, i["top"]), min(x1, i["x1"]), min(y1, i["bottom"]))
        if c[2] > c[0] and c[3] > c[1]:
            p.crop(c).to_image(resolution=300).save(out / f"captura_{n:03}_{k}.png")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pdf"); ap.add_argument("salida"); ap.add_argument("--paginas")
    a = ap.parse_args()
    out = Path(a.salida); out.mkdir(parents=True, exist_ok=True)
    try:
        ind = indice(PdfReader(a.pdf))
    except Exception as ex:
        print("aviso: no se pudo leer el índice del PDF:", ex); ind = []
    filas, datos, texto, total = [], [], [], 0
    with pdfplumber.open(a.pdf) as pdf:
        for n, p in enumerate(pdf.pages, 1):
            t = p.extract_text() or ""
            imgs = len(capturas(p))
            pal = len(t.split()); total += pal
            datos.append((pal, imgs))
            tit = next((l.strip() for l in t.splitlines() if len(l.strip()) > 3), "")
            filas.append(f"| {n} | {pal} | {imgs} | {tit[:70].replace('|', '/')} |")
            texto.append(f"\n\n===== PÁGINA {n} =====\n{t}")
        if a.paginas:
            for n in rango(a.paginas):
                if 1 <= n <= len(pdf.pages):
                    guardar(pdf.pages[n - 1], n, out)
    res = [f"# {Path(a.pdf).name}", f"{len(filas)} páginas, {total} palabras", ""]
    if total < 20 * len(filas):
        res += ["AVISO: casi no hay texto; parece escaneado. Exporta las páginas con --paginas y léelas como imagen.", ""]
    cab = ["| Página | Palabras | Capturas | Primera línea |", "|---|---|---|---|"]
    ind = [f for f in ind if isinstance(f[2], int)]
    if len(filas) > 100 and ind:
        # Manual largo: una fila por capítulo o sección; el detalle queda aparte.
        res += ["Las páginas son las del PDF, no las impresas. Detalle por página en paginas.md.", "",
                "| Sección | Páginas | Palabras | Capturas |", "|---|---|---|---|"]
        sec = [f for f in ind if f[0] <= 1]
        for k, (niv, t, p) in enumerate(sec):
            # Un capítulo llega hasta el siguiente de su nivel; una sección, hasta la que sigue.
            q = next((x[2] for x in sec[k + 1:] if x[0] <= niv), len(filas) + 1)
            tramo = datos[p - 1:max(p, q - 1)]
            nom = t.replace("|", "/")
            res.append(f"| {'· ' * niv}{nom} | {p}-{max(p, q - 1)} | {sum(d[0] for d in tramo)} | {sum(d[1] for d in tramo)} |")
        (out / "paginas.md").write_text("\n".join(cab + filas), encoding="utf-8")
    else:
        res += ["Las páginas son las del PDF, no las impresas.", "", "## Índice del PDF"]
        res += [f"{'  ' * n}- {t} (p. {p})" for n, t, p in ind] or ["No trae índice; dedúcelo de texto.md."]
        res += ["", "## Páginas", *cab, *filas]
    (out / "resumen.md").write_text("\n".join(res), encoding="utf-8")
    (out / "texto.md").write_text("".join(texto), encoding="utf-8")
    print("\n".join(res[:3])); print("listo:", out / "resumen.md", "y", out / "texto.md")


if __name__ == "__main__":
    main()
