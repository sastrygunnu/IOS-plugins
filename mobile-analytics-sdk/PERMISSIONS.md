# Privacy & Permissions Guide 🔐

## Important: Location Tracking is OPT-IN

**Location tracking is DISABLED by default** for privacy compliance. You must:
1. ✅ Ask user permission explicitly
2. ✅ Explain why you need it (App Store requirement)
3. ✅ Let users opt-out anytime
4. ✅ Follow GDPR/CCPA regulations

---

## iOS Location Permissions

### 1. Add to Info.plist

**Required keys** (your app will be rejected without these):

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>We use your location to provide personalized content and improve your experience. Location data helps us show you nearby stores and relevant offers.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>We use your location to provide personalized content and improve your experience, even when the app is in the background.</string>
```

**Note**: The description text is what users see in the permission dialog. Make it clear and honest!

### 2. Request Permission in Code

```swift
import CoreLocation

class ViewController: UIViewController, CLLocationManagerDelegate {
    let locationManager = CLLocationManager()

    func requestLocationPermission() {
        locationManager.delegate = self

        // Request permission
        locationManager.requestWhenInUseAuthorization()

        // After user grants permission, enable analytics tracking
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            // Permission granted - enable location tracking
            enableAnalyticsLocation()
        case .denied, .restricted:
            // Permission denied - analytics works without location
            print("Location permission denied")
        case .notDetermined:
            // Not yet decided
            break
        @unknown default:
            break
        }
    }

    func enableAnalyticsLocation() {
        // Enable location tracking in analytics
        Task {
            await analytics.enableLocationTracking()
        }
    }
}
```

### 3. Show Permission Dialog to User

**Best Practice**: Show WHY before asking

```swift
func showLocationBenefits() {
    let alert = UIAlertController(
        title: "Enable Location?",
        message: "We'd like to show you nearby stores and personalized offers. Your location is never shared with third parties.",
        preferredStyle: .alert
    )

    alert.addAction(UIAlertAction(title: "Enable", style: .default) { _ in
        self.requestLocationPermission()
    })

    alert.addAction(UIAlertAction(title: "No Thanks", style: .cancel) { _ in
        // Analytics still works without location
    })

    present(alert, animated: true)
}
```

---

## Android Location Permissions

### 1. Add to AndroidManifest.xml

```xml
<manifest>
    <!-- Fine location (GPS) - Optional -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />

    <!-- Coarse location (Network-based) - Optional -->
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

    <!-- For Android 10+ background location - Optional -->
    <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
</manifest>
```

**Important**: Mark as optional if not core to your app!

### 2. Request Permission in Code

```kotlin
import android.Manifest
import android.content.pm.PackageManager
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private val LOCATION_PERMISSION_REQUEST = 1001

    fun requestLocationPermission() {
        when {
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED -> {
                // Permission already granted
                enableAnalyticsLocation()
            }

            shouldShowRequestPermissionRationale(
                Manifest.permission.ACCESS_FINE_LOCATION
            ) -> {
                // Show explanation to user
                showLocationRationale()
            }

            else -> {
                // Request permission
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.ACCESS_FINE_LOCATION),
                    LOCATION_PERMISSION_REQUEST
                )
            }
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)

        when (requestCode) {
            LOCATION_PERMISSION_REQUEST -> {
                if (grantResults.isNotEmpty() &&
                    grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    // Permission granted
                    enableAnalyticsLocation()
                } else {
                    // Permission denied - analytics works without location
                    println("Location permission denied")
                }
            }
        }
    }

    private fun enableAnalyticsLocation() {
        // Enable location tracking in analytics
        lifecycleScope.launch {
            analytics.enableLocationTracking()
        }
    }

    private fun showLocationRationale() {
        AlertDialog.Builder(this)
            .setTitle("Enable Location?")
            .setMessage("We'd like to show you nearby stores and personalized offers. Your location is never shared with third parties.")
            .setPositiveButton("Enable") { _, _ ->
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.ACCESS_FINE_LOCATION),
                    LOCATION_PERMISSION_REQUEST
                )
            }
            .setNegativeButton("No Thanks", null)
            .show()
    }
}
```

---

## What Happens Without Location Permission?

**Analytics SDK still works perfectly!** ✅

Without location permission:
- ✅ All events tracked
- ✅ Screen views tracked
- ✅ Auto-instrumentation works
- ✅ Crash reports work
- ✅ Device info captured
- ❌ Location fields (city/state) will be `null`

**Location is 100% optional** - the SDK gracefully handles missing permissions.

---

## Privacy Best Practices

### 1. **Ask at the Right Time**
❌ **Bad**: Ask on app launch (user doesn't understand why)
✅ **Good**: Ask when user tries to use location feature (store locator, delivery, etc.)

### 2. **Explain Why**
❌ **Bad**: Generic "We need your location"
✅ **Good**: "Find nearby stores and get personalized offers"

### 3. **Make It Optional**
✅ Let app work without location
✅ Provide value even without permission
✅ Don't block core features

### 4. **Respect Denial**
✅ Don't ask repeatedly
✅ Don't punish users who decline
✅ Provide settings to enable later

### 5. **Be Transparent**
✅ Clear privacy policy
✅ Show what data is collected
✅ Explain how it's used
✅ Allow data deletion

---

## Recommended Implementation

### Option 1: Ask When Relevant (Best UX)

```swift
// When user opens "Store Locator" feature
func openStoreLocator() {
    if locationPermissionGranted {
        // Show nearby stores
        showNearbyStores()
    } else {
        // Explain benefit and ask
        showLocationBenefitDialog {
            self.requestLocationPermission()
        }
    }
}
```

### Option 2: Settings Toggle (User Control)

```swift
// In Settings screen
Toggle("Enable Location", isOn: $locationEnabled)
    .onChange(of: locationEnabled) { enabled in
        if enabled {
            requestLocationPermission()
        } else {
            disableLocationTracking()
        }
    }
```

### Option 3: One-time Prompt (Simple)

```swift
// Show once on first launch
func application(_ application: UIApplication,
                didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {

    if isFirstLaunch && userHasntDecidedYet {
        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
            self.showLocationPermissionPrompt()
        }
    }

    return true
}
```

---

## Legal Requirements

### GDPR (Europe)
- ✅ Must get explicit consent
- ✅ Must explain data usage
- ✅ Must allow opt-out
- ✅ Must allow data deletion

### CCPA (California)
- ✅ Must disclose data collection
- ✅ Must allow opt-out
- ✅ Must not discriminate against opt-outs

### App Store (iOS)
- ✅ Must include usage description in Info.plist
- ✅ Description must be clear and accurate
- ✅ Apps can be rejected for vague descriptions

### Play Store (Android)
- ✅ Must declare permissions in manifest
- ✅ Must request runtime permissions
- ✅ Must explain why permission is needed

---

## SDK Privacy Features

The SDK is privacy-first by design:

### 1. **Opt-in Location**
```typescript
// Location tracking is OFF by default
// Must explicitly enable
await analytics.enableLocationTracking(); // ← Requires permission
```

### 2. **Privacy Modes**
```typescript
analytics.initialize({
    apiKey: 'key',
    privacyMode: 'anonymized' // Hash all user IDs
});
```

### 3. **Data Encryption**
```typescript
// All data encrypted before sending
analytics.initialize({
    apiKey: 'key',
    enableEncryption: true // AES-256 encryption
});
```

### 4. **User Control**
```typescript
// Users can disable tracking anytime
analytics.setTrackingEnabled(false);

// Clear all stored data
analytics.clearUserData();
```

---

## Example: Complete Privacy-Compliant Setup

### iOS
```swift
class AppCoordinator {
    func setupAnalytics() {
        // 1. Initialize SDK (no location yet)
        MobileAnalyticsSDK.shared.initialize(config: config) { _ in }

        // 2. Enable auto-tracking (no location)
        AutoInstrumentation.shared.enable(analytics: MobileAnalyticsSDK.shared)

        // 3. Ask for location permission when relevant
        // (e.g., when user opens store locator)
    }

    func userOpenedStoreLocator() {
        // Ask permission in context
        showLocationDialog(
            title: "Find Nearby Stores",
            message: "Allow location to show stores near you?"
        ) { granted in
            if granted {
                self.requestLocationPermission()
            }
        }
    }
}
```

### Android
```kotlin
class AppCoordinator {
    fun setupAnalytics() {
        // 1. Initialize SDK (no location yet)
        MobileAnalyticsSDK.getInstance().initialize(context, config) { }

        // 2. Enable auto-tracking (no location)
        AutoInstrumentation.getInstance().enable(application)

        // 3. Location requested contextually
    }

    fun userOpenedStoreLocator() {
        if (hasLocationPermission()) {
            showNearbyStores()
        } else {
            askLocationPermission(
                reason = "Find stores near you"
            )
        }
    }
}
```

---

## Summary

✅ **Location is OPT-IN only**
✅ **Must ask permission** (iOS & Android requirement)
✅ **Must explain why** (App Store requirement)
✅ **SDK works without location** (graceful degradation)
✅ **User can opt-out anytime**
✅ **Privacy modes available** (anonymization, encryption)

**The SDK respects privacy by default. Location tracking only works after:**
1. User grants OS permission
2. You call `enableLocationTracking()`

---

## Need Help?

- Check [GDPR Compliance Guide](./GDPR.md)
- Review [Privacy Policy Template](./PRIVACY_POLICY.md)
- See [Example Apps](./examples/) for reference implementations
