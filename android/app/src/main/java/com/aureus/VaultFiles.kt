package com.aureus

import android.content.ContentResolver
import android.net.Uri
import android.provider.OpenableColumns
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import java.io.File
import java.util.UUID

internal object VaultFiles {
    fun copy(resolver: ContentResolver, sources: List<Uri>, directory: File): WritableArray {
        directory.mkdirs()
        File(directory, ".nomedia").createNewFile()
        val copies = Arguments.createArray()
        for (uri in sources.distinct()) {
            try {
                copies.pushMap(copyOne(resolver, uri, directory))
            } catch (_: Exception) {
                copies.pushNull()
            }
        }
        return copies
    }

    private fun copyOne(resolver: ContentResolver, uri: Uri, directory: File): WritableMap {
        require(uri.scheme == ContentResolver.SCHEME_CONTENT)
        val mime = resolver.getType(uri).orEmpty()
        require(mime.startsWith("image/") || mime.startsWith("video/"))
        val columns = arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE)
        val (name, expectedSize) = resolver.query(uri, columns, null, null, null)?.use { cursor ->
            if (!cursor.moveToFirst()) return@use null
            val nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            val sizeIndex = cursor.getColumnIndex(OpenableColumns.SIZE)
            val label = if (nameIndex >= 0) cursor.getString(nameIndex) else null
            val size = if (sizeIndex >= 0 && !cursor.isNull(sizeIndex)) cursor.getLong(sizeIndex) else null
            label to size
        } ?: (null to null)
        val file = File(directory, "${UUID.randomUUID()}.vault")
        writeCopy(resolver, uri, file, expectedSize)
        return Arguments.createMap().apply {
            putString("filename", file.name)
            putString("originalName", name ?: "media")
            putString("vaultPath", file.absolutePath)
            putString("mediaType", if (mime.startsWith("video/")) "video" else "image")
            putDouble("fileSize", file.length().toDouble())
            putString("contentUri", if (expectedSize == file.length()) uri.toString() else null)
        }
    }

    private fun writeCopy(resolver: ContentResolver, uri: Uri, file: File, expectedSize: Long?) {
        val temp = File.createTempFile("incoming-", ".part", file.parentFile)
        try {
            val bytes = checkNotNull(resolver.openInputStream(uri)).use { input ->
                temp.outputStream().use { output ->
                    val copied = input.copyTo(output)
                    output.fd.sync()
                    copied
                }
            }
            check(bytes > 0 && temp.length() == bytes)
            check(expectedSize == null || expectedSize <= 0 || bytes == expectedSize)
            check(temp.renameTo(file))
        } finally {
            temp.delete()
        }
    }
}
