package com.aureus

import android.app.Activity
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer

class ReportPickerModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private var pending: Promise? = null
    private val request = 9017

    init {
        context.addActivityEventListener(object : BaseActivityEventListener() {
            override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
                if (requestCode != request) return
                val result = pending ?: return
                pending = null
                val uri = data?.data
                if (resultCode != Activity.RESULT_OK || uri == null) {
                    result.resolve(null)
                    return
                }
                Thread { readReport(uri, result) }.start()
            }
        })
    }

    override fun getName() = "ReportPicker"

    @ReactMethod
    fun choose(promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null || pending != null) {
            promise.reject("BUSY", "Volvé a abrir el selector.")
            return
        }
        val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_LOCAL_ONLY, true)
            putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("text/csv", "application/csv", "text/plain",
                "text/comma-separated-values", "application/vnd.ms-excel", "application/octet-stream"))
        }
        pending = promise
        try {
            activity.startActivityForResult(picker, request)
        } catch (error: Exception) {
            pending = null
            promise.reject("PICKER", "No se pudo abrir el selector.")
        }
    }

    private fun readReport(uri: Uri, promise: Promise) {
        try {
            require(uri.scheme == "content")
            val input = requireNotNull(reactApplicationContext.contentResolver.openInputStream(uri))
            val bytes = ByteArrayOutputStream()
            input.use { stream ->
                val buffer = ByteArray(8192)
                while (true) {
                    val count = stream.read(buffer)
                    if (count < 0) break
                    if (bytes.size() + count > 2 * 1024 * 1024) {
                        promise.reject("SIZE", "El archivo supera los 2 MB. Elegí un período más corto.")
                        return
                    }
                    bytes.write(buffer, 0, count)
                }
            }
            val text = Charsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes.toByteArray()))
            promise.resolve(text.toString())
        } catch (error: Exception) {
            promise.reject("READ", "No se pudo leer el archivo. Elegí un CSV en UTF-8.")
        }
    }
}
