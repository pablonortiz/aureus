package com.aureus

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.net.Uri
import net.lingala.zip4j.io.outputstream.ZipOutputStream
import net.lingala.zip4j.model.ZipParameters
import net.lingala.zip4j.model.enums.AesKeyStrength
import net.lingala.zip4j.model.enums.CompressionMethod
import net.lingala.zip4j.model.enums.EncryptionMethod
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.security.DigestOutputStream
import java.security.MessageDigest

internal class BackupArchive(private val context: Context) {
    private val resolver = context.contentResolver

    fun create(uri: Uri, snapshot: File, key: CharArray): Int {
        check(snapshot.length() > 0)
        val directory = File(context.filesDir, "vault")
        val files = if (directory.exists()) {
            checkNotNull(directory.listFiles { file -> file.isFile && file.name.endsWith(".vault") })
        } else emptyArray()
        val issues = inspectSnapshot(snapshot, files)
        val digest = MessageDigest.getInstance("SHA-256")
        checkNotNull(resolver.openOutputStream(uri, "w")).buffered(65536).use { output ->
            ZipOutputStream(DigestOutputStream(output, digest), key).use { archive ->
                archive.addFile("aureus.db", snapshot)
                archive.addFiles(files)
            }
        }
        verify(uri, digest.digest())
        return issues
    }

    private fun inspectSnapshot(snapshot: File, files: Array<File>): Int {
        val sizes = files.associate { it.name to it.length() }.toMutableMap()
        var warnings = 0
        SQLiteDatabase.openDatabase(snapshot.path, null, SQLiteDatabase.OPEN_READONLY).use { database ->
            database.rawQuery("PRAGMA quick_check(1)", null).use { rows ->
                check(rows.moveToFirst() && rows.getString(0) == "ok")
            }
            val hasMedia = database.rawQuery("SELECT 1 FROM sqlite_master WHERE type='table' AND name='gallery_media'", null)
                .use { it.moveToFirst() }
            if (hasMedia) {
                database.rawQuery("SELECT filename, file_size FROM gallery_media", null).use { rows ->
                    while (rows.moveToNext()) {
                        val actual = sizes.remove(rows.getString(0))
                        if (actual == null || actual <= 0 || actual != rows.getLong(1)) warnings++
                    }
                }
            }
        }
        return warnings + sizes.size
    }

    private fun ZipOutputStream.addFiles(files: Array<File>) {
        val names = JSONObject()
        for ((index, file) in files.withIndex()) {
            val entry = "files/${index + 1}.bin"
            addFile(entry, file)
            names.put(entry, file.name)
        }
        val manifest = JSONObject().put("version", 1).put("files", names).toString().toByteArray()
        manifest.inputStream().use { input -> addEntry("index.json", input, manifest.size.toLong()) }
    }

    private fun ZipOutputStream.addFile(name: String, file: File) {
        file.inputStream().use { input -> addEntry(name, input, file.length()) }
    }

    private fun ZipOutputStream.addEntry(name: String, input: InputStream, length: Long) {
        putNextEntry(ZipParameters().apply {
            fileNameInZip = name
            entrySize = length
            compressionMethod = CompressionMethod.STORE
            isEncryptFiles = true
            encryptionMethod = EncryptionMethod.AES
            aesKeyStrength = AesKeyStrength.KEY_STRENGTH_256
        })
        check(input.copyTo(this, 65536) == length)
        closeEntry()
    }

    private fun verify(uri: Uri, expected: ByteArray) {
        val digest = MessageDigest.getInstance("SHA-256")
        val buffer = ByteArray(65536)
        checkNotNull(resolver.openInputStream(uri)).use { input ->
            while (true) {
                val count = input.read(buffer)
                if (count < 0) break
                digest.update(buffer, 0, count)
            }
        }
        check(MessageDigest.isEqual(expected, digest.digest()))
    }
}
