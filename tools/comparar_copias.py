"""Busca datos previos ausentes o modificados en otra copia de Aureus."""

import argparse
from collections import Counter
import filecmp
from pathlib import Path
import re
import sqlite3
import sys

from leer_copia import file_index, open_snapshot


def identifier(name):
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", name):
        raise ValueError("Nombre de tabla o columna no compatible.")
    return f'"{name}"'


def schema(connection):
    tables = connection.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT GLOB 'sqlite_*'"
    )
    return {
        name: [column[1] for column in connection.execute(f"PRAGMA table_info({identifier(name)})")]
        for (name,) in tables
    }


def changed(previous, current, table, columns, updated):
    if not set(columns).issubset(updated):
        return True
    expected = [identifier(column) for column in columns]
    actual = expected.copy()
    if table == "gmail_platform_status" and "status" not in columns:
        if "status" not in updated:
            return True
        expected.append("CASE WHEN is_registered=1 THEN 'finished' ELSE 'pending' END")
        actual.append("status")
    source = identifier(table)
    rows = Counter(previous.execute(f"SELECT {','.join(expected)} FROM {source}"))
    for row in current.execute(f"SELECT {','.join(actual)} FROM {source}"):
        if rows.get(row):
            rows[row] -= 1
    return any(rows.values())


def compare_records(before, after):
    with open_snapshot(before) as previous, open_snapshot(after) as current:
        original = schema(previous)
        updated = schema(current)
        if not {"gmail_accounts", "clipboard_links", "gallery_media"}.issubset(original):
            raise ValueError("La copia de origen no coincide con el esquema de Aureus.")
        differences = [
            table for table, columns in original.items()
            if table not in updated or changed(previous, current, table, columns, updated[table])
        ]
    print(f"{len(original)} tablas revisadas · {len(differences)} con diferencias")
    for table in differences:
        print(f"Revisar {table}")
    return differences


def compare(before, after):
    if before.samefile(after) or (before / "aureus.db").samefile(after / "aureus.db"):
        raise ValueError("Elegí dos copias distintas, anterior y posterior.")
    differences = compare_records(before, after)
    original = file_index(before)
    updated = file_index(after)
    identical = 0
    for name, source in original.items():
        target = updated.get(name)
        if target and source.is_file() and target.is_file() and filecmp.cmp(source, target, shallow=False):
            identical += 1
    print(f"{identical} de {len(original)} archivos previos idénticos byte por byte")
    return int(bool(differences) or identical != len(original))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("anterior", type=Path, help="Carpeta extraída antes de la migración")
    parser.add_argument("posterior", type=Path, help="Carpeta extraída después de la migración")
    arguments = parser.parse_args()
    try:
        return compare(arguments.anterior.resolve(), arguments.posterior.resolve())
    except (OSError, ValueError, TypeError, sqlite3.Error) as error:
        print(f"No se completó la comparación. {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
