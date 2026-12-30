"""Marca la página con una versión nueva para que los navegadores no usen archivos viejos.

Ejecútelo después de cambiar algo en docs/ y antes de subirlo:
    python herramientas/versionar.py
"""
import hashlib
import json
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / "docs"
VERSION_JSON = DOCS / "version.json"
MARCA = re.compile(r"\?v=[0-9a-f]{10}")
META = re.compile(r'(<meta name="version" content=")[^"]*(">)')
# Rutas propias dentro de HTML y JavaScript: css/..., js/..., img/..., py/... y ./modulo.js
RUTA = re.compile(r'(")((?:css|js|img|py)/[\w.-]+|\./[\w.-]+\.js)(")')


def sin_version(texto: str) -> str:
    return META.sub(r"\1\2", MARCA.sub("", texto))


def main() -> None:
    editables = sorted([*DOCS.glob("*.html"), *DOCS.glob("js/*.js")])
    limpios = {p: sin_version(p.read_text(encoding="utf-8")) for p in editables}

    # La versión depende solo del contenido: si nada cambió, no cambia.
    resumen = hashlib.sha256()
    for archivo in sorted(p for p in DOCS.rglob("*") if p.is_file() and p != VERSION_JSON):
        resumen.update(archivo.relative_to(DOCS).as_posix().encode())
        if archivo in limpios:
            resumen.update(limpios[archivo].encode())
        else:
            resumen.update(archivo.read_bytes().replace(b"\r\n", b"\n"))
    version = resumen.hexdigest()[:10]

    for archivo, texto in limpios.items():
        texto = RUTA.sub(rf"\1\2?v={version}\3", texto)
        texto = META.sub(rf"\g<1>{version}\g<2>", texto)
        archivo.write_text(texto, encoding="utf-8", newline="\n")
    VERSION_JSON.write_text(json.dumps({"version": version}) + "\n", encoding="utf-8", newline="\n")
    print(f"Versión de la página: {version}")


if __name__ == "__main__":
    main()
