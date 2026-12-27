#!/usr/bin/env bash
# Revisa la skill y arma kaxbe-gen.skill. Córrelo después de cambiar algo y antes del commit:  ./empaquetar.sh
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT

echo "1. El código se puede leer"
python3 - <<'PY'
import ast, pathlib
for f in pathlib.Path("kaxbe-gen/scripts").glob("*.py"): ast.parse(f.read_text(encoding="utf-8"), str(f))
PY
for f in kaxbe-gen/scripts/*.cjs kaxbe-gen/assets/*.js; do node --check "$f"; done

echo "2. Las guías y archivos que se mencionan existen"
python3 - <<'PY'
import pathlib, re, sys
k = pathlib.Path("kaxbe-gen"); mal = []
guias = [k / "SKILL.md", *(k / "references").glob("*.md")]
for g in guias:
    for r in re.findall(r"\b((?:references|scripts|assets)/[\w./-]+\.\w+)", g.read_text(encoding="utf-8")):
        if not (k / r).exists(): mal.append(f"{g}: {r}")
todo = "".join(g.read_text(encoding="utf-8") for g in guias)
mal += [f"ninguna guía menciona {g.name}" for g in guias[1:] if g.name not in todo]
for m in ("README.md", "README.en.md"):
    for r in re.findall(r'(?:src="|href="|\]\()((?!http|#)[^")#]+)', pathlib.Path(m).read_text(encoding="utf-8")):
        if not pathlib.Path(r).exists(): mal.append(f"{m}: {r}")
sys.exit("\n".join(mal) if mal else 0)
PY

echo "3. Los scripts responden"
s=kaxbe-gen/scripts
python3 $s/serie.py crear "Prueba" --en "$t/videos" > /dev/null
python3 $s/personajes.py guardar "Doña Prueba" --muneco '{"pelo": "mono"}' --en "$t/videos/personajes" > /dev/null
python3 $s/personajes.py lista --en "$t/videos/personajes" | grep -q DonaPrueba
echo '{"titulo": "p", "escenas": [{"tarjeta": {"titulo": "Hola"}, "duracion": 1, "texto": "Hola"}]}' > "$t/plan.json"
python3 $s/render.py "$t/plan.json" --revisar > /dev/null

echo "4. Armar kaxbe-gen.skill y compararlo"
find kaxbe-gen \( -name __pycache__ -o -name .DS_Store -o -name node_modules \) -prune -o -type f -print | LC_ALL=C sort | zip -qX "$t/kaxbe-gen.skill" -@
mkdir "$t/x"; unzip -q "$t/kaxbe-gen.skill" -d "$t/x"
diff -r -x __pycache__ -x .DS_Store -x node_modules kaxbe-gen "$t/x/kaxbe-gen"
cp "$t/kaxbe-gen.skill" kaxbe-gen.skill
echo "listo: kaxbe-gen.skill"
