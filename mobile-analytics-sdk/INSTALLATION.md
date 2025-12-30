# Installation Guide

## Quick Start

### iOS Installation

#### 1. Add SDK to your project

**Using Swift Package Manager:**
```swift
// In Xcode: File > Add Packages
// Enter: https://github.com/your-org/mobile-analytics-sdk
```

**Manual Installation:**
```bash
# Copy the Swift file to your project
cp mobile-analytics-sdk/ios/MobileAnalyticsSDK.swift YourProject/Analytics/
```

#### 2. Initialize in AppDelegate

```swift
import MobileAnalyticsSDK

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {

        // Initialize Analytics
        let config = MobileAnalyticsSDK.AnalyticsConfig(
            apiKey: "YOUR_API_KEY",
            endpoint: "https://your-server.com/api",
            enableAI: true,
            enableOfflineMode: true
        )

        MobileAnalyticsSDK.shared.initialize(config: config) { success in
            print("Analytics ready: \(success)")
        }

        return true
    }
}
```

#### 3. Add Location Permissions (Optional)

Add to `Info.plist`:
```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>We use your location to provide personalized experiences</string>
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>We use your location to provide personalized experiences</string>
```

---

### Android Installation

#### 1. Add SDK to your project

**Using Gradle:**
```gradle
// settings.gradle
dependencyResolutionManagement {
    repositories {
        maven { url 'https://jitpack.io' }
    }
}

// app/build.gradle
dependencies {
    implementation 'com.github.your-org:mobile-analytics-sdk:1.0.0'
}
```

**Manual Installation:**
```bash
# Copy the Kotlin file to your project
cp mobile-analytics-sdk/android/MobileAnalyticsSDK.kt app/src/main/java/com/yourapp/analytics/
```

#### 2. Initialize in Application class

```kotlin
import android.app.Application
import com.mobileanalytics.sdk.MobileAnalyticsSDK

class MyApplication : Application() {
    override fun onCreate() {
        super.onCreate()

        // Initialize Analytics
        val config = MobileAnalyticsSDK.AnalyticsConfig(
            apiKey = "YOUR_API_KEY",
            endpoint = "https://your-server.com/api",
            enableAI = true,
            enableOfflineMode = true
        )

        MobileAnalyticsSDK.getInstance().initialize(this, config) { success ->
            println("Analytics ready: $success")
        }
    }
}
```

#### 3. Add to AndroidManifest.xml

```xml
<manifest>
    <application
        android:name=".MyApplication"
        ...>
    </application>

    <!-- Permissions -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Optional: For location tracking -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
</manifest>
```

---

### React Native Installation

#### 1. Install package

```bash
npm install @mobile-analytics/sdk
# or
yarn add @mobile-analytics/sdk
```

#### 2. Initialize in App.tsx

```typescript
import { useEffect } from 'react';
import analytics from '@mobile-analytics/sdk';

function App() {
  useEffect(() => {
    // Initialize on app start
    analytics.initialize({
      apiKey: 'YOUR_API_KEY',
      endpoint: 'https://your-server.com/api',
      enableAI: true,
      enableOfflineMode: true
    }).then(() => {
      console.log('Analytics ready');
    });
  }, []);

  return (
    <YourApp />
  );
}
```

#### 3. Track screens with navigation

```typescript
import { useEffect } from 'react';
import { useRoute } from '@react-navigation/native';
import analytics from '@mobile-analytics/sdk';

function Screen() {
  const route = useRoute();

  useEffect(() => {
    analytics.trackScreen(route.name);
  }, [route.name]);

  return <View>...</View>;
}
```

---

## Backend Server Setup

### 1. Install Backend

```bash
cd mobile-analytics-sdk/backend
npm install
```

### 2. Configure Environment

```bash
# Copy example env file
cp .env.example .env

# Edit .env
MONGODB_URI=mongodb://localhost:27017/analytics
API_KEY=your-secret-api-key
PORT=3000
```

### 3. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

### 4. Verify Installation

```bash
curl http://localhost:3000/health
# Should return: {"status": "ok"}
```

---

## Dashboard Setup

### 1. Install Dashboard

```bash
cd mobile-analytics-sdk/dashboard
npm install
```

### 2. Configure API Endpoint

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### 3. Start Dashboard

```bash
# Development
npm run dev

# Open browser
open http://localhost:3001
```

### 4. Login

```
Default credentials:
Email: admin@analytics.com
Password: admin123
```

---

## Usage Examples

### Track Events

```typescript
// Simple event
analytics.trackEvent('button_clicked', {
  button: 'checkout',
  screen: 'cart'
});

// With location (automatic)
await analytics.enableLocationTracking();
analytics.trackEvent('store_search');
// Includes: city, state, country, lat, lng
```

### Track Screens

```typescript
analytics.trackScreen('ProductDetails', {
  product_id: '123',
  category: 'electronics'
});
```

### Track Performance

```typescript
const start = Date.now();
await fetchData();
analytics.trackPerformance('api_call', Date.now() - start);
```

### Handle Crashes

```typescript
try {
  dangerousOperation();
} catch (error) {
  await analytics.reportEnhancedCrash(error);
}
```

### Remote Config

```typescript
// Get dynamic values (no app rebuild!)
const timeout = analytics.getConfigNumber('api_timeout', 5000);
const enabled = analytics.getConfigBoolean('new_feature', false);

// Listen for changes
analytics.onConfigChange('feature_flag', (value) => {
  console.log('Feature changed:', value);
});
```

---

## Verification

### Test Analytics Events

```typescript
// Send a test event
analytics.trackEvent('test_event', {
  test: true,
  timestamp: Date.now()
});

// Check dashboard at http://localhost:3001
// You should see the event appear in real-time
```

### Test Location

```typescript
const location = await analytics.getCurrentLocation();
console.log(location);
// Should show: { city, state, country, latitude, longitude }
```

### Test AI Insights

```typescript
// Generate some activity
for (let i = 0; i < 30; i++) {
  analytics.trackEvent('click', { count: i });
}

// Check dashboard > AI Insights
// Should show anomaly detection, segmentation, etc.
```

---

## Troubleshooting

### iOS: Analytics not working

1. Check API key is correct
2. Verify network permissions
3. Check console for errors: `MobileAnalyticsSDK`

### Android: Crashes on init

1. Check `AndroidManifest.xml` has application name
2. Verify internet permission
3. Check ProGuard rules if using minification

### Events not appearing in dashboard

1. Check backend server is running
2. Verify API endpoint URL
3. Check browser console for errors
4. Verify API key matches

### Location not working

1. Check location permissions granted
2. Verify GPS is enabled
3. Check `Info.plist` / `AndroidManifest.xml`

---

## Production Deployment

### Backend

```bash
# Using Docker
docker build -t analytics-backend ./backend
docker run -p 3000:3000 analytics-backend

# Using Node.js
cd backend
npm run build
NODE_ENV=production node dist/server.js
```

### Dashboard

```bash
# Using Vercel
cd dashboard
vercel deploy --prod

# Using Docker
docker build -t analytics-dashboard ./dashboard
docker run -p 3001:3001 analytics-dashboard
```

---

## Next Steps

1. ✅ SDK installed and initialized
2. ✅ Backend server running
3. ✅ Dashboard accessible
4. 📊 View analytics at http://localhost:3001
5. 💬 Ask questions about your data in real-time
6. 🤖 Get AI-powered insights automatically

For more help, see:
- [API Documentation](./API.md)
- [Dashboard Guide](./dashboard/README.md)
- [Backend Guide](./backend/README.md)
