#!/usr/bin/env python3
"""Busca voces de Google por acento. El nombre que salga va en voz.nombre del plan.

Uso (requiere GEMINI_API_KEY):
  python voces.py                      acentos del español que hay y cuántas voces tiene cada uno
  python voces.py "puerto rico"        voces cuyo acento, región o descripción lo mencionan
  python voces.py mexic --genero male  solo de hombre (female: de mujer)
  python voces.py argentin --idioma es
"""
import argparse, collections, json, os, sys, unicodedata, urllib.error, urllib.parse, urllib.request

URL = "https://generativelanguage.googleapis.com/v1beta/voices"


def plano(x):
    return unicodedata.normalize("NFKD", str(x)).encode("ascii", "ignore").decode().lower()


def lista(clave):
    voces, pagina = [], ""
    while True:
        q = {"page_size": 1000, "type": "prebuilt", **({"page_token": pagina} if pagina else {})}
        pet = urllib.request.Request(f"{URL}?{urllib.parse.urlencode(q)}", headers={"x-goog-api-key": clave})
        try:
            with urllib.request.urlopen(pet, timeout=60) as r:
                d = json.load(r)
        except urllib.error.HTTPError as ex:
            sys.exit(f"ERROR: Google respondió {ex.code}: {ex.read().decode(errors='replace')[:300]}")
        except urllib.error.URLError as ex:
            sys.exit(f"ERROR: no hay conexión con Google: {ex.reason}")
        voces += d.get("voices", [])
        pagina = d.get("next_page_token") or d.get("nextPageToken") or ""
        if not pagina:
            return voces


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("busca", nargs="?"); ap.add_argument("--idioma", default="es"); ap.add_argument("--genero", choices=["male", "female", "neutral"])
    a = ap.parse_args()
    clave = os.environ.get("GEMINI_API_KEY")
    if not clave:
        sys.exit("ERROR: falta GEMINI_API_KEY. Sin clave, elige la voz en Google AI Studio. Ver references/voz.md")
    def de(v, *ks):
        x = next((v[k] for k in ks if v.get(k)), "")
        return ", ".join(map(str, x)) if isinstance(x, list) else str(x)
    vs = [v for v in lista(clave) if plano(de(v, "language_code", "languageCode")).startswith(plano(a.idioma)) and (not a.genero or de(v, "gender").lower() == a.genero)]
    if not a.busca:
        for (ac, reg), n in collections.Counter((de(v, "accent"), de(v, "region_code", "regionCode")) for v in vs).most_common():
            print(f"{n:4}  {ac or 'sin acento anotado'}  {reg}")
        if not vs:
            print(f"no hay voces en el idioma {a.idioma}")
        return
    b = plano(a.busca)
    hay = [v for v in vs if b in plano(" ".join(de(v, *k) for k in (("accent",), ("region_code", "regionCode"), ("description",), ("display_name", "displayName"), ("language_code", "languageCode"))))]
    if not hay:
        sys.exit(f"ninguna voz menciona «{a.busca}». Corre el script sin buscar nada para ver los acentos que sí hay")
    for v in hay:
        print(f"{de(v, 'id', 'name')}: {de(v, 'accent')}, {de(v, 'gender')}, tono {de(v, 'pitch')}. {de(v, 'description')[:110]}")


if __name__ == "__main__":
    main()
