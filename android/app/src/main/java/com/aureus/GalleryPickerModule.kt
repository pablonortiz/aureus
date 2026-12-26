package com.aureus

import android.app.Activity
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import java.io.File

class GalleryPickerModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var pickerPromise: Promise? = null
    private var vaultDirPath: String = ""

    companion object {
        const val PICK_REQUEST_CODE = 9003
    }

    init {
        reactContext.addActivityEventListener(object : BaseActivityEventListener() {
            override fun onActivityResult(
                activity: Activity,
                requestCode: Int,
                resultCode: Int,
                data: Intent?
            ) {
                if (requestCode == PICK_REQUEST_CODE) {
                    if (resultCode != Activity.RESULT_OK || data == null) {
                        pickerPromise?.resolve(Arguments.createArray())
                        pickerPromise = null
                        return
                    }

                    val promise = pickerPromise
                    val dir = vaultDirPath
                    pickerPromise = null

                    // Process on background thread to avoid blocking UI
                    Thread {
                        try {
                            val results = processPickedFiles(data, dir)
                            promise?.resolve(results)
                        } catch (e: Exception) {
                            promise?.reject("PROCESS_ERROR", e.message)
                        }
                    }.start()
                }
            }
        })
    }

    override fun getName(): String = "GalleryPicker"

    @ReactMethod
    fun pickAndImport(vaultDir: String, promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            promise.resolve(Arguments.createArray())
            return
        }

        vaultDirPath = vaultDir
        pickerPromise = promise

        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_MIME_TYPES, arrayOf("image/*", "video/*"))
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }

        activity.startActivityForResult(intent, PICK_REQUEST_CODE)
    }

    private fun processPickedFiles(data: Intent, vaultDir: String): WritableArray {
        val resolver = reactApplicationContext.contentResolver

        // Collect all selected URIs
        val uris = mutableListOf<Uri>()
        val clipData = data.clipData
        if (clipData != null) {
            for (i in 0 until clipData.itemCount) {
                uris.add(clipData.getItemAt(i).uri)
            }
        } else if (data.data != null) {
            uris.add(data.data!!)
        }

        return VaultFiles.copy(resolver, uris, File(vaultDir))
    }
}
