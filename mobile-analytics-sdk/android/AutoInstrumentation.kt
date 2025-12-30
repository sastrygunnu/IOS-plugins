/**
 * Auto-Instrumentation for Android
 * Automatically tracks events without manual code
 */

package com.mobileanalytics.sdk

import android.app.Activity
import android.app.Application
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.widget.*
import androidx.fragment.app.Fragment
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentManager
import okhttp3.*
import java.io.IOException

class AutoInstrumentation private constructor() {

    companion object {
        @Volatile
        private var instance: AutoInstrumentation? = null

        fun getInstance(): AutoInstrumentation {
            return instance ?: synchronized(this) {
                instance ?: AutoInstrumentation().also { instance = it }
            }
        }
    }

    private var isEnabled = false
    private val analytics = MobileAnalyticsSDK.getInstance()

    /**
     * Enable auto-instrumentation
     */
    fun enable(application: Application) {
        if (isEnabled) return
        isEnabled = true

        // Hook into activity lifecycle
        application.registerActivityLifecycleCallbacks(activityLifecycleCallbacks)

        // Hook into network requests (OkHttp)
        hookNetworkRequests()
    }

    // MARK: - Activity Lifecycle Tracking

    private val activityLifecycleCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
            analytics.trackEvent("screen_created", mapOf(
                "screen_name" to activity.localClassName,
                "auto_tracked" to true
            ))

            // Hook views for this activity
            activity.window.decorView.post {
                hookActivityViews(activity)
            }
        }

        override fun onActivityStarted(activity: Activity) {
            analytics.trackEvent("screen_started", mapOf(
                "screen_name" to activity.localClassName,
                "auto_tracked" to true
            ))
        }

        override fun onActivityResumed(activity: Activity) {
            // Track screen view automatically
            analytics.trackScreenView(activity.localClassName, mapOf(
                "auto_tracked" to true,
                "class_name" to activity.javaClass.simpleName
            ))

            // Hook fragments if available
            if (activity is FragmentActivity) {
                hookFragments(activity.supportFragmentManager)
            }
        }

        override fun onActivityPaused(activity: Activity) {
            analytics.trackEvent("screen_paused", mapOf(
                "screen_name" to activity.localClassName,
                "auto_tracked" to true
            ))
        }

        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
        override fun onActivityDestroyed(activity: Activity) {}
    }

    // MARK: - View Interaction Tracking

    private fun hookActivityViews(activity: Activity) {
        val rootView = activity.window.decorView.rootView
        hookViewsRecursively(rootView)
    }

    private fun hookViewsRecursively(view: View) {
        when (view) {
            is Button -> hookButton(view)
            is CheckBox -> hookCheckBox(view)
            is RadioButton -> hookRadioButton(view)
            is Switch -> hookSwitch(view)
            is EditText -> hookEditText(view)
            is ListView -> hookListView(view)
            is RecyclerView -> hookRecyclerView(view)
            is ViewGroup -> {
                // Recursively hook child views
                for (i in 0 until view.childCount) {
                    hookViewsRecursively(view.getChildAt(i))
                }
            }
        }
    }

    private fun hookButton(button: Button) {
        button.setOnClickListener { view ->
            analytics.trackEvent("button_tap", mapOf(
                "button_text" to button.text.toString(),
                "button_id" to view.resources.getResourceEntryName(view.id),
                "auto_tracked" to true
            ))

            // Call existing listener if any
            (view.tag as? View.OnClickListener)?.onClick(view)
        }
    }

    private fun hookCheckBox(checkBox: CheckBox) {
        checkBox.setOnCheckedChangeListener { buttonView, isChecked ->
            analytics.trackEvent("checkbox_toggle", mapOf(
                "checkbox_text" to checkBox.text.toString(),
                "checked" to isChecked,
                "auto_tracked" to true
            ))
        }
    }

    private fun hookRadioButton(radioButton: RadioButton) {
        radioButton.setOnCheckedChangeListener { buttonView, isChecked ->
            if (isChecked) {
                analytics.trackEvent("radio_select", mapOf(
                    "radio_text" to radioButton.text.toString(),
                    "auto_tracked" to true
                ))
            }
        }
    }

    private fun hookSwitch(switch: Switch) {
        switch.setOnCheckedChangeListener { buttonView, isChecked ->
            analytics.trackEvent("switch_toggle", mapOf(
                "switch_state" to isChecked,
                "auto_tracked" to true
            ))
        }
    }

    private fun hookEditText(editText: EditText) {
        editText.setOnFocusChangeListener { view, hasFocus ->
            if (hasFocus) {
                analytics.trackEvent("text_field_focus", mapOf(
                    "hint" to editText.hint.toString(),
                    "auto_tracked" to true
                ))
            } else {
                analytics.trackEvent("text_field_blur", mapOf(
                    "hint" to editText.hint.toString(),
                    "has_value" to editText.text.isNotEmpty(),
                    "auto_tracked" to true
                ))
            }
        }
    }

    private fun hookListView(listView: ListView) {
        listView.setOnItemClickListener { parent, view, position, id ->
            analytics.trackEvent("list_item_tap", mapOf(
                "position" to position,
                "item_id" to id,
                "auto_tracked" to true
            ))
        }
    }

    private fun hookRecyclerView(recyclerView: androidx.recyclerview.widget.RecyclerView) {
        recyclerView.addOnScrollListener(object : androidx.recyclerview.widget.RecyclerView.OnScrollListener() {
            override fun onScrollStateChanged(recyclerView: androidx.recyclerview.widget.RecyclerView, newState: Int) {
                if (newState == androidx.recyclerview.widget.RecyclerView.SCROLL_STATE_IDLE) {
                    analytics.trackEvent("recycler_scroll_end", mapOf(
                        "auto_tracked" to true
                    ))
                }
            }
        })
    }

    // MARK: - Fragment Tracking

    private fun hookFragments(fragmentManager: FragmentManager) {
        fragmentManager.registerFragmentLifecycleCallbacks(
            object : FragmentManager.FragmentLifecycleCallbacks() {
                override fun onFragmentResumed(fm: FragmentManager, f: Fragment) {
                    analytics.trackScreenView(f.javaClass.simpleName, mapOf(
                        "auto_tracked" to true,
                        "fragment" to true
                    ))
                }
            },
            true
        )
    }

    // MARK: - Network Request Tracking

    private fun hookNetworkRequests() {
        // Create OkHttp interceptor for auto-tracking
        val interceptor = object : Interceptor {
            override fun intercept(chain: Interceptor.Chain): Response {
                val request = chain.request()
                val startTime = System.currentTimeMillis()

                analytics.trackEvent("network_request_start", mapOf(
                    "url" to request.url.toString(),
                    "method" to request.method,
                    "auto_tracked" to true
                ))

                var response: Response? = null
                var exception: IOException? = null

                try {
                    response = chain.proceed(request)
                } catch (e: IOException) {
                    exception = e
                }

                val duration = System.currentTimeMillis() - startTime

                val eventProperties = mutableMapOf<String, Any>(
                    "url" to request.url.toString(),
                    "method" to request.method,
                    "duration_ms" to duration,
                    "auto_tracked" to true
                )

                if (response != null) {
                    eventProperties["status_code"] = response.code
                    eventProperties["success"] = response.isSuccessful
                } else if (exception != null) {
                    eventProperties["error"] = exception.message ?: "Network error"
                    eventProperties["success"] = false
                }

                analytics.trackEvent("network_request_complete", eventProperties)

                if (exception != null) throw exception
                return response!!
            }
        }

        // Note: Apps using OkHttp should add this interceptor to their client
        // We can provide a builder method for this
    }

    /**
     * Get OkHttp interceptor for network tracking
     */
    fun getNetworkInterceptor(): Interceptor {
        return object : Interceptor {
            override fun intercept(chain: Interceptor.Chain): Response {
                val request = chain.request()
                val startTime = System.currentTimeMillis()

                var response: Response? = null
                try {
                    response = chain.proceed(request)
                } catch (e: IOException) {
                    val duration = System.currentTimeMillis() - startTime
                    analytics.trackEvent("network_error", mapOf(
                        "url" to request.url.toString(),
                        "error" to e.message,
                        "duration_ms" to duration,
                        "auto_tracked" to true
                    ))
                    throw e
                }

                val duration = System.currentTimeMillis() - startTime
                analytics.trackEvent("network_success", mapOf(
                    "url" to request.url.toString(),
                    "status" to response.code,
                    "duration_ms" to duration,
                    "auto_tracked" to true
                ))

                return response
            }
        }
    }
}
