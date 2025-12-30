# Quick Start Guide ⚡

Get up and running in 5 minutes!

## 1. Start the Backend Server

```bash
cd mobile-analytics-sdk/backend

# Install dependencies
npm install

# Set up environment
cp .env.example .env

# Start MongoDB (Docker)
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Start server
npm run dev
```

Server running at: `http://localhost:3000`

## 2. Start the Dashboard

```bash
cd mobile-analytics-sdk/dashboard

# Install dependencies
npm install

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://localhost:3000" > .env.local

# Start dashboard
npm run dev
```

Dashboard running at: `http://localhost:3001`

## 3. Install SDK in Your App

### iOS (One Line!)

```swift
// AppDelegate.swift
import MobileAnalyticsSDK

// In didFinishLaunching
MobileAnalyticsSDK.shared.initialize(
    config: MobileAnalyticsSDK.AnalyticsConfig(
        apiKey: "your-api-key",
        endpoint: "http://localhost:3000/api"
    )
) { _ in }

// Enable AUTO-TRACKING (no manual events needed!)
AutoInstrumentation.shared.enable(analytics: MobileAnalyticsSDK.shared)
```

### Android (One Line!)

```kotlin
// MyApplication.kt
class MyApp : Application() {
    override fun onCreate() {
        super.onCreate()

        // Initialize
        MobileAnalyticsSDK.getInstance().initialize(
            this,
            MobileAnalyticsSDK.AnalyticsConfig(
                apiKey = "your-api-key",
                endpoint = "http://localhost:3000/api"
            )
        ) { }

        // Enable AUTO-TRACKING (no manual events needed!)
        AutoInstrumentation.getInstance().enable(this)
    }
}
```

## 4. (Optional) Enable Location Tracking

**Location is OPT-IN and requires user permission!**

```swift
// iOS - Request permission first
import CoreLocation

let locationManager = CLLocationManager()
locationManager.requestWhenInUseAuthorization()

// After permission granted
await analytics.enableLocationTracking()
```

```kotlin
// Android - Request permission first
ActivityCompat.requestPermissions(
    this,
    arrayOf(Manifest.permission.ACCESS_FINE_LOCATION),
    REQUEST_CODE
)

// After permission granted
analytics.enableLocationTracking()
```

**See [PERMISSIONS.md](./PERMISSIONS.md) for complete guide!**

## 5. That's It! 🎉

Now:
- ✅ **All events are auto-tracked** (screens, taps, swipes, forms, network requests)
- ✅ **Location data included** (city/state) - if permission granted
- ✅ **Device info captured** (30+ metrics)
- ✅ **Crashes logged** with AI analysis
- ✅ **Dashboard live** at http://localhost:3001
- ✅ **Works perfectly without location** - it's 100% optional!

## 6. Ask Questions About Your Data

Open the dashboard and use the AI Query interface:

```
"How many users are in San Francisco?"
"What's my most used feature today?"
"Show me crashes from the last hour"
"Which screens have slow load times?"
```

Get instant answers with charts and insights!

## What Gets Tracked Automatically

### User Interactions
- ✅ Button taps
- ✅ List item selections
- ✅ Form field focus/blur
- ✅ Switch/checkbox toggles
- ✅ Swipes and gestures

### Screens
- ✅ Screen views
- ✅ Screen transitions
- ✅ Time on screen
- ✅ Screen load times

### Network
- ✅ API requests
- ✅ Response times
- ✅ Success/failure rates
- ✅ Network errors

### App Lifecycle
- ✅ App launches
- ✅ App background/foreground
- ✅ Memory warnings
- ✅ Crashes with full context

### Location (OPT-IN - requires user permission)
- ✅ City, State, Country (after permission granted)
- ✅ GPS coordinates (after permission granted)
- ✅ Location changes (after permission granted)
- ⚠️ **SDK works perfectly without location!**

### Performance
- ✅ App start time
- ✅ Screen load times
- ✅ Frame rates
- ✅ Memory usage

## Example Dashboard Queries

Try these in the AI Query box:

1. **"How many users do I have today?"**
   - Instant count with breakdown by hour

2. **"What are my top features?"**
   - Ranked list with usage percentages

3. **"Where are users located?"**
   - Map visualization with city/state

4. **"Show crashes with AI analysis"**
   - Crash reports with suggested fixes

5. **"What's the average app start time?"**
   - Performance metrics with trends

## Manual Events (Optional)

You can still track custom events:

### iOS
```swift
analytics.trackEvent("purchase_completed", properties: [
    "amount": 99.99,
    "product_id": "123"
])
```

### Android
```kotlin
analytics.trackEvent("purchase_completed", mapOf(
    "amount" to 99.99,
    "product_id" to "123"
))
```

## Remote Config (No Rebuild!)

Update app behavior without rebuild:

### Backend
```bash
curl -X POST http://localhost:3000/api/config \
  -H "Authorization: Bearer your-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "key": "show_promo_banner",
    "value": true,
    "type": "boolean"
  }'
```

### App (Instantly Gets New Value)
```swift
let showBanner = analytics.getConfigBoolean("show_promo_banner", false)
if showBanner {
    showPromoBanner()
}
```

## Production Deployment

See [INSTALLATION.md](./INSTALLATION.md) for full deployment guide.

Quick Docker setup:

```bash
# Backend + MongoDB
docker-compose up -d

# Dashboard
cd dashboard && npm run build && npm start
```

## Troubleshooting

**Events not showing?**
- Check backend is running: `http://localhost:3000/health`
- Verify API key matches
- Check browser console for errors

**Auto-tracking not working?**
- Ensure `AutoInstrumentation.enable()` is called
- Check it's called AFTER SDK initialization

**Location not working?**
- Grant location permissions in app
- Enable location tracking: `analytics.enableLocationTracking()`

## Next Steps

- 📖 Read [full documentation](./README.md)
- 🚀 Deploy to production
- 🤖 Customize AI insights
- 📊 Create custom dashboards

---

**Need help?** Check the [FAQ](./FAQ.md) or open an [issue](https://github.com/your-org/mobile-analytics-sdk/issues).
