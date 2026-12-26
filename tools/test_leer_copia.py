from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest

import leer_copia


class SampleBackup(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.folder = Path(temporary.name).resolve()
        self.output = self.folder / "fotos"
        self.database = self.folder / "aureus.db"
        self.manifest = self.folder / "index.json"
        self.manifest.write_text(json.dumps({
            "version": 1, "files": {"files/1.bin": "first.vault", "files/2.bin": "last.vault"}
        }))
        connection = sqlite3.connect(self.database)
        with connection:
            connection.executescript("""
                CREATE TABLE gmail_accounts (email_prefix TEXT);
                INSERT INTO gmail_accounts VALUES ('privado');
                CREATE TABLE clipboard_links (content TEXT);
                INSERT INTO clipboard_links VALUES ('secreto');
                CREATE TABLE gallery_media (id INTEGER PRIMARY KEY, filename TEXT,
                    original_name TEXT, file_size INTEGER, trashed_at TEXT);
                INSERT INTO gallery_media VALUES
                    (1, 'first.vault', '../vacación.webp', 4, NULL),
                    (2, 'last.vault', 'viaje.mp4', 3, '2020-01-01');
            """)
        connection.close()
        self.files = self.folder / "files"
        self.files.mkdir()
        self.photo = self.files / "1.bin"
        self.video = self.files / "2.bin"
        self.photo.write_bytes(b"foto")
        self.video.write_bytes(b"mp4")
        self.stdout = StringIO()
        stream = redirect_stdout(self.stdout)
        stream.__enter__()
        self.addCleanup(stream.__exit__, None, None, None)


class RecoveryTests(SampleBackup):
    def test_exports_regular_and_trashed_bytes_without_mutating_inputs(self):
        previous = self.database.read_bytes()
        self.assertEqual(leer_copia.inspect(self.folder, self.output), 0)
        self.assertEqual((self.output / "1-.._vacación.webp").read_bytes(), b"foto")
        self.assertEqual((self.output / "papelera-2-viaje.mp4").read_bytes(), b"mp4")
        self.assertEqual(self.database.read_bytes(), previous)
        self.assertEqual(self.photo.read_bytes(), b"foto")
        self.assertNotRegex(self.stdout.getvalue(), "privado|secreto|vacación|viaje")

    def test_declines_existing_directory(self):
        self.assertRaises(FileExistsError, leer_copia.inspect, self.folder, self.files)
        self.assertEqual(self.video.read_bytes(), b"mp4")

    def test_flags_truncated_and_missing_media(self):
        self.photo.write_bytes(b"fo")
        self.video.unlink()
        self.assertEqual(leer_copia.inspect(self.folder, self.output), 1)
        self.assertEqual(list(self.output.iterdir()), [])

    def test_rejects_entry_outside_archive(self):
        self.manifest.write_text('{"version":1,"files":{"../1.bin":"first.vault"}}')
        self.assertRaises(ValueError, leer_copia.inspect, self.folder, self.output)
        self.assertFalse(self.output.exists())

    def test_rejects_link_to_other_file(self):
        self.photo.unlink()
        self.photo.symlink_to(self.video)
        self.assertRaises(ValueError, leer_copia.inspect, self.folder, self.output)

    def test_rejects_link_to_alternate_media_folder(self):
        alternate = self.folder / "elsewhere"
        self.files.rename(alternate)
        self.files.symlink_to(alternate, target_is_directory=True)
        self.assertRaises(ValueError, leer_copia.inspect, self.folder, self.output)

    def test_corrupt_index_prevents_export(self):
        self.manifest.write_text('{"version":1,"files":[]}')
        self.assertRaises(ValueError, leer_copia.inspect, self.folder, self.output)
        self.assertFalse(self.output.exists())
