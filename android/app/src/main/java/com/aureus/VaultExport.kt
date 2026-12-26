package com.aureus

import android.content.ContentResolver
import android.content.ContentValues
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import androidx.annotation.RequiresApi
import java.io.File
import java.io.OutputStream

internal object VaultExport {
    fun save(resolver: ContentResolver, source: File, originalName: String): String {
        require(source.isFile && source.length() > 0)
        val name = File(originalName).name.takeUnless { it.isBlank() || it == "." || it == ".." } ?: "media"
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            saveScoped(resolver, source, name)
        } else {
            saveLegacy(source, name)
        }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun saveScoped(resolver: ContentResolver, source: File, name: String): String {
        val extension = name.substringAfterLast('.', "").lowercase()
        val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension)
        val values = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, name)
            put(MediaStore.Downloads.MIME_TYPE, mime ?: "application/octet-stream")
            put(MediaStore.Downloads.IS_PENDING, 1)
        }
        val uri = checkNotNull(resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values))
        try {
            checkNotNull(resolver.openOutputStream(uri)).use { copy(source, it) }
            val publish = ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }
            check(resolver.update(uri, publish, null, null) == 1)
            return name
        } catch (error: Exception) {
            resolver.delete(uri, null, null)
            throw error
        }
    }

    @Suppress("DEPRECATION")
    private fun saveLegacy(source: File, name: String): String {
        val directory = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        directory.mkdirs()
        val target = File.createTempFile("Aureus-", "-$name", directory)
        try {
            target.outputStream().use { copy(source, it) }
            check(target.length() == source.length())
            return target.name
        } catch (error: Exception) {
            target.delete()
            throw error
        }
    }

    private fun copy(source: File, output: OutputStream) {
        val bytes = source.inputStream().use { it.copyTo(output) }
        check(bytes > 0 && bytes == source.length())
    }
}
