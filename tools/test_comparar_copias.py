import shutil
import sqlite3

from comparar_copias import compare
from test_leer_copia import SampleBackup


class ComparisonTests(SampleBackup):
    def setUp(self):
        super().setUp()
        self.updated = self.folder / "actualizada"
        self.sql(self.folder, """
          CREATE TABLE gmail_platform_status (id INTEGER PRIMARY KEY, is_registered INTEGER);
          INSERT INTO gmail_platform_status VALUES (1,1),(2,0);
        """)
        shutil.copytree(self.folder, self.updated)
        self.sql(self.updated, """
          ALTER TABLE gmail_platform_status ADD COLUMN status TEXT DEFAULT 'pending';
          UPDATE gmail_platform_status SET status='finished' WHERE is_registered=1;
          CREATE TABLE clipboard_pins (id INTEGER);
        """)

    def sql(self, folder, statements):
        connection = sqlite3.connect(folder / "aureus.db")
        with connection:
            connection.executescript(statements)
        connection.close()

    def test_reordered_media_and_additions_are_allowed(self):
        self.sql(self.updated, "INSERT INTO gmail_accounts VALUES ('nueva')")
        (self.updated / "index.json").write_text(
            '{"version":1,"files":{"files/2.bin":"first.vault","files/1.bin":"last.vault"}}'
        )
        (self.updated / "files/1.bin").write_bytes(b"mp4")
        (self.updated / "files/2.bin").write_bytes(b"foto")
        self.assertEqual(compare(self.folder, self.updated), 0)
        self.assertNotRegex(self.stdout.getvalue(), "privado|secreto|vacación|viaje")

    def test_detects_change_with_same_number_of_rows(self):
        self.sql(self.updated, "UPDATE clipboard_links SET content='otro'")
        self.assertEqual(compare(self.folder, self.updated), 1)
        self.assertNotRegex(self.stdout.getvalue(), "privado|secreto|otro")

    def test_checks_status_migration(self):
        self.sql(self.updated, "UPDATE gmail_platform_status SET status='pending'")
        self.assertEqual(compare(self.folder, self.updated), 1)

    def test_detects_trashed_file_replaced_by_same_sized_file(self):
        (self.updated / "files/2.bin").write_bytes(b"mp3")
        self.assertEqual(compare(self.folder, self.updated), 1)

    def test_detects_missing_table(self):
        self.sql(self.updated, "DROP TABLE gmail_platform_status")
        self.assertEqual(compare(self.folder, self.updated), 1)

    def test_requires_distinct_snapshots(self):
        self.assertRaises(ValueError, compare, self.folder, self.folder)
