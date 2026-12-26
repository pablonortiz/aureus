"""Comprueba una copia local de Aureus ya extraída con 7-Zip."""

import argparse
from contextlib import contextmanager
import json
from pathlib import Path
import re
import shutil
import sqlite3
import sys


def file_index(directory):
    index = directory / "index.json"
    root = directory / "files"
    if index.is_symlink() or root.is_symlink() or not index.is_file():
        raise ValueError("Ubicación del índice o los archivos inválida.")
    manifest = json.loads(index.read_text(encoding="utf-8"))
    if not isinstance(manifest, dict) or manifest.get("version") != 1:
        raise ValueError("Versión de copia desconocida.")
    if not isinstance(manifest.get("files"), dict):
        raise ValueError("Índice inválido.")
    sources = {}
    for entry, name in manifest["files"].items():
        if not re.fullmatch(r"files/[0-9]+\.bin", entry) or not isinstance(name, str) or name in sources:
            raise ValueError("Índice inválido.")
        source = directory / entry
        if source.is_symlink() or source.resolve().parent != root:
            raise ValueError("Ubicación de archivo inválida.")
        sources[name] = source
    return sources


@contextmanager
def open_snapshot(directory):
    database = directory / "aureus.db"
    if database.is_symlink() or not database.is_file():
        raise ValueError("Falta aureus.db.")
    connection = sqlite3.connect(f"{database.as_uri()}?mode=ro&immutable=1", uri=True)
    try:
        connection.execute("PRAGMA trusted_schema=OFF")
        if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("La base no pasó la verificación de SQLite.")
        if connection.execute("PRAGMA foreign_key_check").fetchone():
            raise ValueError("Se encontraron referencias rotas en la base.")
        yield connection
    finally:
        connection.close()


def read_database(directory):
    with open_snapshot(directory) as connection:
        counts = connection.execute(
            "SELECT (SELECT count(*) FROM gmail_accounts), (SELECT count(*) FROM clipboard_links)"
        ).fetchone()
        records = connection.execute(
            "SELECT id, filename, original_name, file_size, trashed_at FROM gallery_media ORDER BY id"
        ).fetchall()
        return counts, records


def recover(source, output, record):
    number, _, original, _, trashed = record
    name = re.sub(r"[^\w.\- ]", "_", original or "archivo")[-58:]
    prefix = "papelera-" if trashed else ""
    target = output / f"{prefix}{int(number)}-{name}"
    with source.open("rb") as content, target.open("xb") as copy:
        shutil.copyfileobj(content, copy, 1024 * 1024)


def inspect(directory, output=None):
    (accounts, clips), records = read_database(directory)
    sources = file_index(directory)
    if output is not None:
        output.mkdir(mode=0o700, exist_ok=False)
    missing = changed = available = 0
    for record in records:
        source = sources.pop(record[1], None)
        if not source or not source.is_file():
            missing += 1
            continue
        size = source.stat().st_size
        if not size or size != record[3]:
            changed += 1
            continue
        available += 1
        if output is not None:
            recover(source, output, record)
    print(f"SQLite correcto · {accounts} cuentas · {clips} entradas de Clipboard")
    print(f"{available} archivos verificados de {len(records)}, incluida la papelera")
    if missing or changed or sources:
        print(f"{missing} faltantes · {changed} con tamaño distinto o desconocido · {len(sources)} sin registro")
        return 1
    return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("carpeta", type=Path, help="Carpeta extraída de una copia propia")
    parser.add_argument("--recuperar", type=Path, help="Crear una carpeta nueva con fotos y videos sin cifrar")
    arguments = parser.parse_args()
    try:
        return inspect(arguments.carpeta.resolve(), arguments.recuperar)
    except FileExistsError:
        print("Elegí una carpeta de salida que todavía no exista.", file=sys.stderr)
    except (OSError, ValueError, KeyError, TypeError, sqlite3.Error) as error:
        print(f"No se completó la revisión. {error}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
