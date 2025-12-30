/**
 * Android Usage Example
 */

package com.example.app

import android.app.Application
import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import com.mobileanalytics.sdk.MobileAnalyticsSDK
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class MyApplication : Application() {

    override fun onCreate() {
        super.onCreate()

        // Initialize Analytics
        initializeAnalytics()
    }

    private fun initializeAnalytics() {
        val config = MobileAnalyticsSDK.AnalyticsConfig(
            apiKey = "YOUR_API_KEY",
            endpoint = "https://api.yourcompany.com",
            enableAI = true,
            enableOfflineMode = true,
            batchSize = 20,
            flushInterval = 10000,
            privacyMode = MobileAnalyticsSDK.PrivacyMode.FULL,
            enableCrashReporting = true,
            enablePerformanceMonitoring = true
        )

        MobileAnalyticsSDK.getInstance().initialize(this, config) { success ->
            println("Analytics initialized: $success")
        }
    }
}

class ProductActivity : AppCompatActivity() {

    private val analytics = MobileAnalyticsSDK.getInstance()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_product)

        // Track screen view
        analytics.trackScreenView("ProductDetails", mapOf(
            "product_id" to "123",
            "category" to "electronics"
        ))
    }

    fun onAddToCartClicked() {
        // Track event
        analytics.trackEvent("add_to_cart", mapOf(
            "product_id" to "123",
            "quantity" to 1,
            "price" to 29.99
        ))
    }

    fun onCheckoutClicked() {
        val startTime = System.currentTimeMillis()

        // Process checkout
        processCheckout { result ->
            val duration = (System.currentTimeMillis() - startTime).toDouble()

            // Track performance
            analytics.trackPerformance(
                "checkout_duration",
                duration,
                mapOf("result" to result)
            )
        }
    }

    private fun processCheckout(callback: (String) -> Unit) {
        // Checkout logic
        callback("success")
    }
}

class LocationTrackingExample {

    private val analytics = MobileAnalyticsSDK.getInstance()

    fun enableAnalyticsLocation() {
        // Track event with location
        analytics.trackEvent("store_locator_opened", mapOf(
            "user_intent" to "find_nearby_stores"
        ))

        // Event will automatically include:
        // - city
        // - state
        // - country
        // - latitude
        // - longitude
    }
}

class ErrorHandlingExample {

    private val analytics = MobileAnalyticsSDK.getInstance()

    fun handleError() {
        try {
            riskyOperation()
        } catch (e: Exception) {
            // Report crash
            analytics.reportCrash(
                exception = e.javaClass.simpleName,
                stackTrace = e.stackTraceToString(),
                reason = e.message ?: "Unknown error"
            )
        }
    }

    private fun riskyOperation() {
        // Some operation that might fail
        throw RuntimeException("Something went wrong")
    }
}

class PerformanceTrackingExample {

    private val analytics = MobileAnalyticsSDK.getInstance()

    fun trackAppStartTime(startTime: Long) {
        val duration = System.currentTimeMillis() - startTime
        analytics.trackAppStartTime(duration)
    }

    fun trackScreenLoad() {
        val startTime = System.currentTimeMillis()

        // Load screen data
        loadScreenData {
            val duration = System.currentTimeMillis() - startTime
            analytics.trackScreenLoadTime("Dashboard", duration)
        }
    }

    private fun loadScreenData(callback: () -> Unit) {
        // Load data
        callback()
    }
}

// Coroutine-based usage
class CoroutineExample {

    private val scope = CoroutineScope(Dispatchers.Main)
    private val analytics = MobileAnalyticsSDK.getInstance()

    fun trackWithCoroutines() {
        scope.launch {
            // Track events
            analytics.trackEvent("user_action", mapOf(
                "action" to "button_click",
                "timestamp" to System.currentTimeMillis()
            ))

            // Handle errors
            try {
                performAsyncOperation()
            } catch (e: Exception) {
                analytics.reportCrash(
                    exception = e.javaClass.simpleName,
                    stackTrace = e.stackTraceToString()
                )
            }
        }
    }

    private suspend fun performAsyncOperation() {
        // Async operation
    }
}
