/**
 * Android Native Implementation - Mobile Analytics SDK
 * Kotlin wrapper for the analytics SDK with Android-specific features
 */

package com.mobileanalytics.sdk

import android.app.Activity
import android.app.Application
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.util.DisplayMetrics
import android.webkit.JavascriptInterface
import android.webkit.WebView
import kotlinx.coroutines.*
import org.json.JSONObject
import java.util.*

class MobileAnalyticsSDK private constructor() {

    companion object {
        @Volatile
        private var instance: MobileAnalyticsSDK? = null

        fun getInstance(): MobileAnalyticsSDK {
            return instance ?: synchronized(this) {
                instance ?: MobileAnalyticsSDK().also { instance = it }
            }
        }
    }

    // Properties
    private var config: AnalyticsConfig? = null
    private var webView: WebView? = null
    private var isInitialized = false
    private val scope = CoroutineScope(Dispatchers.Main + SupervisorJob())

    // Configuration
    data class AnalyticsConfig(
        val apiKey: String,
        val endpoint: String? = null,
        val enableAI: Boolean = true,
        val enableOfflineMode: Boolean = true,
        val batchSize: Int = 20,
        val flushInterval: Long = 10000,
        val privacyMode: PrivacyMode = PrivacyMode.FULL,
        val enableCrashReporting: Boolean = true,
        val enablePerformanceMonitoring: Boolean = true
    )

    enum class PrivacyMode {
        FULL, ANONYMIZED, MINIMAL
    }

    // Initialization
    fun initialize(context: Context, config: AnalyticsConfig, callback: (Boolean) -> Unit) {
        this.config = config

        // Collect device and app info
        val deviceInfo = collectDeviceInfo(context)
        val appInfo = collectAppInfo(context)

        // Setup WebView
        scope.launch {
            val success = setupWebView(context)
            if (!success) {
                callback(false)
                return@launch
            }

            // Initialize SDK via JavaScript
            val initScript = """
                import('MobileAnalytics').then(module => {
                    const analytics = module.default;
                    analytics.initialize({
                        apiKey: '${config.apiKey}',
                        endpoint: '${config.endpoint ?: ""}',
                        enableAI: ${config.enableAI},
                        enableOfflineMode: ${config.enableOfflineMode},
                        batchSize: ${config.batchSize},
                        flushInterval: ${config.flushInterval},
                        privacyMode: '${config.privacyMode.name.toLowerCase()}',
                        enableCrashReporting: ${config.enableCrashReporting},
                        enablePerformanceMonitoring: ${config.enablePerformanceMonitoring}
                    }).then(() => {
                        analytics.setDeviceInfo(${deviceInfo.toJSON()});
                        analytics.setAppInfo(${appInfo.toJSON()});
                        window.AndroidInterface.onInitialized(true);
                    }).catch(error => {
                        window.AndroidInterface.onInitialized(false);
                    });
                });
            """.trimIndent()

            withContext(Dispatchers.Main) {
                webView?.evaluateJavascript(initScript) { _ ->
                    isInitialized = true
                    if (config.enableCrashReporting) {
                        setupCrashReporting()
                    }
                    callback(true)
                }
            }
        }

        // Setup lifecycle observer if context is Application
        if (context is Application) {
            setupLifecycleObserver(context)
        }
    }

    // WebView Setup
    private suspend fun setupWebView(context: Context): Boolean = withContext(Dispatchers.Main) {
        try {
            webView = WebView(context).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                addJavascriptInterface(AndroidInterface(), "AndroidInterface")
            }

            // Load SDK bundle
            val assetManager = context.assets
            val jsCode = assetManager.open("mobile-analytics-sdk.js").bufferedReader().use { it.readText() }

            webView?.evaluateJavascript(jsCode) { _ -> }
            true
        } catch (e: Exception) {
            e.printStackTrace()
            false
        }
    }

    // Event Tracking
    fun trackEvent(eventName: String, properties: Map<String, Any>? = null) {
        if (!isInitialized) {
            println("Analytics SDK not initialized")
            return
        }

        val propertiesJSON = properties?.let { JSONObject(it).toString() } ?: "{}"

        val script = """
            import('MobileAnalytics').then(module => {
                module.default.trackEvent('$eventName', $propertiesJSON);
            });
        """.trimIndent()

        webView?.evaluateJavascript(script, null)
    }

    fun trackScreenView(screenName: String, properties: Map<String, Any>? = null) {
        val props = (properties ?: emptyMap()).toMutableMap()
        props["screen_name"] = screenName
        trackEvent("screen_view", props)
    }

    // Performance Tracking
    fun trackPerformance(metricName: String, value: Double, context: Map<String, Any>? = null) {
        if (!isInitialized) return

        val contextJSON = context?.let { JSONObject(it).toString() } ?: "{}"

        val script = """
            import('MobileAnalytics').then(module => {
                module.default.trackPerformance('$metricName', $value, $contextJSON);
            });
        """.trimIndent()

        webView?.evaluateJavascript(script, null)
    }

    fun trackAppStartTime(duration: Long) {
        trackPerformance("app_start_time", duration.toDouble())
    }

    fun trackScreenLoadTime(screenName: String, duration: Long) {
        trackPerformance(
            "screen_load_time",
            duration.toDouble(),
            mapOf("screen" to screenName)
        )
    }

    // Device Info Collection
    private fun collectDeviceInfo(context: Context): DeviceInfo {
        val displayMetrics = context.resources.displayMetrics

        return DeviceInfo(
            platform = "android",
            osVersion = Build.VERSION.RELEASE,
            deviceModel = Build.MODEL,
            manufacturer = Build.MANUFACTURER,
            screenResolution = "${displayMetrics.widthPixels}x${displayMetrics.heightPixels}",
            locale = Locale.getDefault().toString(),
            timezone = TimeZone.getDefault().id,
            networkType = getNetworkType(context),
            batteryLevel = getBatteryLevel(context),
            availableMemory = getAvailableMemory()
        )
    }

    private fun collectAppInfo(context: Context): AppInfo {
        val packageInfo = context.packageManager.getPackageInfo(context.packageName, 0)

        return AppInfo(
            appVersion = packageInfo.versionName ?: "unknown",
            appBuild = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                packageInfo.longVersionCode.toString()
            } else {
                @Suppress("DEPRECATION")
                packageInfo.versionCode.toString()
            },
            appId = context.packageName
        )
    }

    private fun getNetworkType(context: Context): String {
        // Simplified - in production use ConnectivityManager
        return "wifi" // or "cellular", "none"
    }

    private fun getBatteryLevel(context: Context): Double? {
        // Simplified battery level detection
        return null
    }

    private fun getAvailableMemory(): Double? {
        val runtime = Runtime.getRuntime()
        val usedMemory = (runtime.totalMemory() - runtime.freeMemory()) / 1024.0 / 1024.0
        return usedMemory
    }

    // Crash Reporting
    private fun setupCrashReporting() {
        val defaultHandler = Thread.getDefaultUncaughtExceptionHandler()

        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            reportCrash(
                exception = throwable.javaClass.simpleName,
                stackTrace = throwable.stackTraceToString(),
                reason = throwable.message ?: "Unknown"
            )

            defaultHandler?.uncaughtException(thread, throwable)
        }
    }

    fun reportCrash(exception: String, stackTrace: String, reason: String = "Unknown") {
        val escapedStackTrace = stackTrace.replace("\n", "\\n").replace("\"", "\\\"")

        val script = """
            import('MobileAnalytics').then(module => {
                module.default.reportCrash(
                    '$exception',
                    '$escapedStackTrace',
                    { reason: '$reason' }
                );
            });
        """.trimIndent()

        webView?.evaluateJavascript(script, null)
    }

    // Lifecycle Observer
    private fun setupLifecycleObserver(application: Application) {
        application.registerActivityLifecycleCallbacks(object : Application.ActivityLifecycleCallbacks {
            override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {}

            override fun onActivityStarted(activity: Activity) {
                trackEvent("app_foreground")
            }

            override fun onActivityResumed(activity: Activity) {}

            override fun onActivityPaused(activity: Activity) {}

            override fun onActivityStopped(activity: Activity) {
                trackEvent("app_background")
                flush()
            }

            override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}

            override fun onActivityDestroyed(activity: Activity) {}
        })
    }

    // Flush events
    fun flush() {
        val script = """
            import('MobileAnalytics').then(module => {
                module.default.flush();
            });
        """.trimIndent()

        webView?.evaluateJavascript(script, null)
    }

    // User Management
    fun setUserId(userId: String) {
        val script = """
            import('MobileAnalytics').then(module => {
                module.default.setUserId('$userId');
            });
        """.trimIndent()

        webView?.evaluateJavascript(script, null)
    }

    // Helper Data Classes
    data class DeviceInfo(
        val platform: String,
        val osVersion: String,
        val deviceModel: String,
        val manufacturer: String,
        val screenResolution: String,
        val locale: String,
        val timezone: String,
        val networkType: String,
        val batteryLevel: Double?,
        val availableMemory: Double?
    ) {
        fun toJSON(): String {
            return JSONObject().apply {
                put("platform", platform)
                put("osVersion", osVersion)
                put("deviceModel", deviceModel)
                put("manufacturer", manufacturer)
                put("screenResolution", screenResolution)
                put("locale", locale)
                put("timezone", timezone)
                put("networkType", networkType)
                batteryLevel?.let { put("batteryLevel", it) }
                availableMemory?.let { put("availableMemory", it) }
            }.toString()
        }
    }

    data class AppInfo(
        val appVersion: String,
        val appBuild: String,
        val appId: String
    ) {
        fun toJSON(): String {
            return JSONObject().apply {
                put("appVersion", appVersion)
                put("appBuild", appBuild)
                put("appId", appId)
            }.toString()
        }
    }

    // JavaScript Interface
    inner class AndroidInterface {
        @JavascriptInterface
        fun onInitialized(success: Boolean) {
            println("Analytics SDK initialized: $success")
        }

        @JavascriptInterface
        fun onInsight(insightJSON: String) {
            // Handle AI insights
            println("AI Insight: $insightJSON")
        }
    }

    // Cleanup
    fun shutdown() {
        trackEvent("app_terminate")
        flush()
        scope.cancel()
    }
}
