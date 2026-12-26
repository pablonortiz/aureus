package com.aureus

import android.app.Activity
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File

class ShareReceiverModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "ShareReceiver"

    init {
        reactContext.addActivityEventListener(object : ActivityEventListener {
            override fun onActivityResult(
                activity: Activity, requestCode: Int, resultCode: Int, data: Intent?
            ) {}

            override fun onNewIntent(intent: Intent) {
                val action = intent.action ?: return
                if (action != Intent.ACTION_SEND && action != Intent.ACTION_SEND_MULTIPLE) return

                Thread {
                    val files = runCatching { processIntent(intent) }.getOrNull()
                    reactApplicationContext
                        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                        .emit("onShareReceived", files)
                }.start()
            }
        })
    }

    @ReactMethod
    fun getShareIntent(promise: Promise) {
        try {
            val intent = reactApplicationContext.currentActivity?.intent
            if (intent == null) {
                promise.resolve(null)
                return
            }

            val action = intent.action
            if (action != Intent.ACTION_SEND && action != Intent.ACTION_SEND_MULTIPLE) {
                promise.resolve(null)
                return
            }

            Thread {
                try {
                    promise.resolve(processIntent(intent))
                } catch (error: Exception) {
                    promise.reject("SHARE_ERROR", error)
                }
            }.start()
        } catch (e: Exception) {
            promise.reject("SHARE_ERROR", e.message)
        }
    }

    @ReactMethod
    fun clearShareIntent() {
        reactApplicationContext.currentActivity?.intent = Intent()
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for NativeEventEmitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for NativeEventEmitter
    }

    private fun processIntent(intent: Intent): WritableArray? {
        val action = intent.action ?: return null
        val uris = mutableListOf<Uri>()

        when (action) {
            Intent.ACTION_SEND -> {
                val uri = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
                }
                if (uri != null) uris.add(uri)
            }
            Intent.ACTION_SEND_MULTIPLE -> {
                val extras = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)
                }
                if (extras != null) uris.addAll(extras)
            }
        }

        if (uris.isEmpty()) return null

        return VaultFiles.copy(
            reactApplicationContext.contentResolver, uris,
            File(reactApplicationContext.filesDir, "vault")
        )
    }
}
