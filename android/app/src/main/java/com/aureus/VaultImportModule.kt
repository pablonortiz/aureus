package com.aureus

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import java.io.File
import java.util.concurrent.Executors

class VaultImportModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var deletePromise: Promise? = null
    private val thumbnails = Executors.newSingleThreadExecutor()

    companion object {
        const val DELETE_REQUEST_CODE = 9002
    }

    init {
        reactContext.addActivityEventListener(object : BaseActivityEventListener() {
            override fun onActivityResult(
                activity: Activity,
                requestCode: Int,
                resultCode: Int,
                data: Intent?
            ) {
                if (requestCode == DELETE_REQUEST_CODE) {
                    deletePromise?.resolve(resultCode == Activity.RESULT_OK)
                    deletePromise = null
                }
            }
        })
    }

    override fun getName(): String = "VaultImport"

    @ReactMethod
    fun generateThumbnail(filename: String, promise: Promise) {
        thumbnails.execute {
            val vault = File(reactApplicationContext.filesDir, "vault")
            promise.resolve(VaultThumbnail.create(vault, filename))
        }
    }

    override fun invalidate() {
        thumbnails.shutdown()
        super.invalidate()
    }

    @ReactMethod
    fun exportToDownloads(sourcePath: String, fileName: String, promise: Promise) {
        Thread {
            try {
                val source = File(sourcePath)
                val directory = File(reactApplicationContext.filesDir, "vault")
                require(source.canonicalFile.parentFile == directory.canonicalFile)
                promise.resolve(VaultExport.save(reactApplicationContext.contentResolver, source, fileName))
            } catch (error: Exception) {
                promise.reject("EXPORT_ERROR", error.message, error)
            }
        }.start()
    }

    @ReactMethod
    fun removeOriginals(uriStrings: ReadableArray, promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R || activity == null || deletePromise != null) {
            promise.resolve(false)
            return
        }
        try {
            val originals = (0 until uriStrings.size()).map { index ->
                val uri = Uri.parse(uriStrings.getString(index))
                if (uri.authority == MediaStore.AUTHORITY) uri
                else checkNotNull(MediaStore.getMediaUri(reactApplicationContext, uri))
            }
            val request = MediaStore.createDeleteRequest(reactApplicationContext.contentResolver, originals)
            deletePromise = promise
            activity.startIntentSenderForResult(
                request.intentSender, DELETE_REQUEST_CODE, null, 0, 0, 0
            )
        } catch (_: Exception) {
            deletePromise = null
            promise.resolve(false)
        }
    }
}
