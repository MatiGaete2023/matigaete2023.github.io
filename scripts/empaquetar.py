"""Create the static AJ distribution from an explicit allowlist of project paths."""
from pathlib import Path
import argparse
import json
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIRECTORIES = ("aj", "regular", "preparacion", "boveda", "pensamiento-critico", "pf93", "docs")
ROOT_FILES = ("index.html", "README.md", "INFORME_SIMULADOR_JURIDICO.md", "preguntas.js")
EXTENSIONS = {".html", ".js", ".css", ".json", ".md", ".txt", ".svg", ".png", ".ico", ".woff2"}
REQUIRED = ("index.html", "aj/approved-bank.js", "regular/perfil-regular.v1.js",
            "preparacion/index.html", "boveda/index.html", "pensamiento-critico/index.html", "pf93/revision.html")


def package(destination, personal_catalog=None):
    destination = destination.resolve()
    if personal_catalog is not None:
        personal_catalog = personal_catalog.resolve()
        if personal_catalog.is_relative_to(ROOT) or destination.is_relative_to(ROOT):
            raise SystemExit("El catálogo y la entrega personal deben estar fuera del repositorio. Especifica --output con una ruta privada externa.")
    missing = [name for name in REQUIRED if not (ROOT / name).is_file()]
    if missing:
        raise SystemExit("Faltan componentes requeridos: " + ", ".join(missing))
    files = {ROOT / name for name in ROOT_FILES if (ROOT / name).is_file()}
    for directory in DIRECTORIES:
        for file in (ROOT / directory).rglob("*"):
            relative = file.relative_to(ROOT)
            if not file.is_file() or file.is_symlink():
                continue
            if {"node_modules", "tests", "__pycache__", ".git"}.intersection(relative.parts):
                continue
            if file.suffix.lower() not in EXTENSIONS:
                continue
            if ".test." in file.name or file.name.startswith(("verification-", "screenshot-")):
                continue
            if file.name == "catalogo-personal.js":
                raise SystemExit("Hay un catálogo personal dentro del código. Muévelo fuera del repositorio antes de empaquetar.")
            if file.suffix.lower() == ".js" and re.search(r"(?:globalThis|window)\s*\.\s*AJ_PERSONAL_VAULT\s*=", file.read_text(encoding="utf-8")):
                raise SystemExit("Se detectó un catálogo personal incluido como JavaScript. La distribución pública se detuvo.")
            if file.suffix.lower() == ".json":
                try:
                    payload = json.loads(file.read_text(encoding="utf-8"))
                except (ValueError, UnicodeError):
                    payload = None
                if isinstance(payload, dict) and payload.get("format") in {"aj-obsidian-catalog", "aj-obsidian-backup"}:
                    raise SystemExit("Se detectó un índice privado dentro del código. La distribución se detuvo para conservar su privacidad.")
            files.add(file)
    personal = None
    if personal_catalog is not None:
        personal_catalog = personal_catalog.resolve()
        subprocess.run(["node", "-e", "const fs=require('node:fs'),V=require(process.argv[1]); const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); V.prepare(p,V.blank());", str(ROOT / "boveda/catalog.js"), str(personal_catalog)], check=True)
        personal = json.loads(personal_catalog.read_text(encoding="utf-8"))
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(destination, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for file in sorted(files):
            name = file.relative_to(ROOT).as_posix()
            if personal is not None and name == "boveda/index.html":
                html = file.read_text(encoding="utf-8")
                html = html.replace('<script defer src="app.js"></script>', '<script defer src="catalogo-personal.js"></script><script defer src="app.js"></script>')
                archive.writestr(name, html)
            else:
                archive.write(file, name)
        if personal is not None:
            archive.writestr("boveda/catalogo-personal.js", "/* Catálogo personal: distribución privada. */\nglobalThis.AJ_PERSONAL_VAULT = " + json.dumps(personal, ensure_ascii=False, separators=(",", ":")) + ";\n")
    with zipfile.ZipFile(destination) as archive:
        if archive.testzip() is not None:
            raise SystemExit("El ZIP no superó su comprobación de integridad.")
    print(json.dumps({"package": str(destination), "files": len(files) + (1 if personal is not None else 0),
                      "personalCatalog": personal is not None,
                      "bytes": destination.stat().st_size}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "dist/AJ-preparacion-regular.zip")
    parser.add_argument("--personal-catalog", type=Path, help="Índice privado externo al repositorio; usar sólo en una distribución personal.")
    args = parser.parse_args()
    package(args.output, args.personal_catalog)
