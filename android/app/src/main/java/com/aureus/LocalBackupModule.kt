package com.aureus

import android.app.Activity
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.security.SecureRandom

class LocalBackupModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val request = 9021
    private var pending: Promise? = null
    private var destination: Uri? = null
    private val snapshot = File(context.cacheDir, "aureus-export.tmp")

    init {
        snapshot.delete()
        context.addActivityEventListener(object : BaseActivityEventListener() {
            override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
                if (requestCode != request) return
                val promise = pending ?: return
                pending = null
                val uri = data?.data
                if (resultCode != Activity.RESULT_OK || uri == null || uri.scheme != "content") {
                    promise.resolve(null)
                    return
                }
                destination = uri
                promise.resolve(snapshot.absolutePath)
            }
        })
    }

    override fun getName() = "LocalBackup"

    @ReactMethod
    fun generateKey(promise: Promise) {
        val random = ByteArray(16)
        SecureRandom().nextBytes(random)
        val hex = random.joinToString("") { "%02X".format(it) }
        promise.resolve(hex.chunked(8).joinToString("-"))
    }

    @ReactMethod
    fun choose(promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null || pending != null || destination != null) {
            promise.reject("BUSY", "Hay otra copia en curso.")
            return
        }
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/zip"
            putExtra(Intent.EXTRA_TITLE, "Aureus-${System.currentTimeMillis()}.zip")
            putExtra(Intent.EXTRA_LOCAL_ONLY, true)
        }
        pending = promise
        try {
            activity.startActivityForResult(intent, request)
        } catch (error: Exception) {
            pending = null
            promise.reject("PICKER", "No se pudo elegir el destino.")
        }
    }

    @ReactMethod
    fun write(password: String, promise: Promise) {
        val uri = destination
        if (uri == null || !password.matches(Regex("[A-F0-9]{8}(-[A-F0-9]{8}){3}"))) {
            promise.reject("MISSING", "Falta el destino o la clave.")
            return
        }
        Thread {
            val key = password.toCharArray()
            try {
                val warnings = BackupArchive(reactApplicationContext).create(uri, snapshot, key)
                promise.resolve(warnings)
            } catch (error: Exception) {
                promise.reject("BACKUP", "No se pudo verificar la copia.")
            } finally {
                key.fill(0.toChar())
            }
        }.start()
    }

    @ReactMethod
    fun discard(promise: Promise) {
        destination = null
        snapshot.delete()
        promise.resolve(null)
    }
}
