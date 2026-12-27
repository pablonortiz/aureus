package com.aureus

import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.media.ThumbnailUtils
import android.os.Build
import android.provider.MediaStore
import java.io.File

internal object VaultThumbnail {
    private const val MAX_EDGE = 384

    fun create(vault: File, filename: String): String? {
        return try {
            val source = File(vault, filename)
            if (source.name != filename || !source.isFile || source.length() == 0L) return null
            val frame = readFrame(source) ?: return null
            try {
                save(frame, source, File(vault, ".thumbnails"))
            } finally {
                frame.recycle()
            }
        } catch (_: Exception) {
            null
        } catch (_: OutOfMemoryError) {
            null
        }
    }

    @Suppress("DEPRECATION")
    private fun readFrame(source: File): Bitmap? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O_MR1) {
            return ThumbnailUtils.createVideoThumbnail(source.path, MediaStore.Video.Thumbnails.MINI_KIND)
        }
        val retriever = MediaMetadataRetriever()
        return try {
            retriever.setDataSource(source.path)
            retriever.getScaledFrameAtTime(
                1_000_000L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, MAX_EDGE, MAX_EDGE
            )
        } finally {
            retriever.release()
        }
    }

    private fun save(frame: Bitmap, source: File, directory: File): String? {
        directory.mkdirs()
        val target = File(directory, "${source.name}.jpg")
        val temp = File.createTempFile("preview-", ".part", directory)
        return try {
            val written = temp.outputStream().use { frame.compress(Bitmap.CompressFormat.JPEG, 85, it) }
            if (written && source.isFile && temp.renameTo(target)) target.absolutePath else null
        } finally {
            temp.delete()
        }
    }
}
