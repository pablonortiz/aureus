package com.aureus

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.os.PersistableBundle
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class SensitiveClipboardModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
    override fun getName() = "SensitiveClipboard"

    @ReactMethod
    fun copy(text: String, promise: Promise) {
        try {
            val clip = ClipData.newPlainText("Aureus", text)
            clip.description.extras = PersistableBundle().apply {
                putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
            }
            reactApplicationContext.getSystemService(ClipboardManager::class.java)
                .setPrimaryClip(clip)
            promise.resolve(null)
        } catch (error: RuntimeException) {
            promise.reject("COPY_FAILED", "No se pudo copiar el texto", error)
        }
    }
}
