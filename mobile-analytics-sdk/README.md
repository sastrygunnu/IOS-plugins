# Mobile Analytics SDK 🚀

Advanced mobile-only cross-platform analytics SDK with AI-powered insights, location tracking, remote configuration, and comprehensive crash reporting.

## Features ✨

### Core Analytics
- 📊 **Event Tracking** - Track custom events with properties
- 🎯 **Screen View Tracking** - Automatic screen navigation monitoring
- ⏱️ **Session Management** - Intelligent session tracking with timeout handling
- 📴 **Offline Support** - Queue events when offline, sync when online
- 🔐 **Privacy-First** - Built-in encryption and anonymization options

### AI-Powered Features 🤖
- 🔍 **Anomaly Detection** - Automatically detect unusual user behavior patterns
- 🎨 **User Segmentation** - AI-driven user classification (power users, at-risk, dormant, etc.)
- 📈 **Predictive Analytics** - Predict user actions and churn risk
- ⚡ **Performance Analysis** - Detect performance degradation and bottlenecks
- 💡 **Smart Insights** - Actionable recommendations based on data patterns

### Advanced Features 🌟
- 📍 **Location Tracking** - GPS coordinates with reverse geocoding (city/state/country)
- 🌍 **Remote Configuration** - Dynamic params without app rebuild
- 📱 **Enhanced Device Info** - 30+ device metrics (memory, CPU, battery, network, etc.)
- 💥 **Smart Crash Reporting** - AI-powered crash analysis with breadcrumbs and context
- 🔄 **Real-time Sync** - Automatic batching and intelligent flushing

## Installation

### iOS (Swift)
```swift
import MobileAnalyticsSDK

let config = MobileAnalyticsSDK.AnalyticsConfig(
    apiKey: "YOUR_API_KEY",
    enableAI: true,
    enableOfflineMode: true,
    enableCrashReporting: true,
    enablePerformanceMonitoring: true
)

MobileAnalyticsSDK.shared.initialize(config: config) { success in
    print("Analytics initialized: \\(success)")
}
```

### Android (Kotlin)
```kotlin
import com.mobileanalytics.sdk.MobileAnalyticsSDK

val config = MobileAnalyticsSDK.AnalyticsConfig(
    apiKey = "YOUR_API_KEY",
    enableAI = true,
    enableOfflineMode = true,
    enableCrashReporting = true,
    enablePerformanceMonitoring = true
)

MobileAnalyticsSDK.getInstance().initialize(context, config) { success ->
    println("Analytics initialized: $success")
}
```

### JavaScript/TypeScript
```typescript
import analytics from '@mobile-analytics/sdk';

await analytics.initialize({
    apiKey: 'YOUR_API_KEY',
    enableAI: true,
    enableOfflineMode: true,
    enableCrashReporting: true,
    enablePerformanceMonitoring: true
});
```

## Usage Examples

### Basic Event Tracking
```typescript
// Track simple event
analytics.trackEvent('button_clicked', {
    button_name: 'checkout',
    screen: 'cart'
});

// Track screen view
analytics.trackScreen('ProductDetails', {
    product_id: '12345',
    category: 'electronics'
});

// Set user ID
analytics.setUserId('user_12345');
```

### Location Tracking (with City/State) 📍
```typescript
// Enable location tracking
await analytics.enableLocationTracking();

// Get current location with city/state
const location = await analytics.getCurrentLocation();
console.log(`User in ${location.city}, ${location.state}`);

// Automatically includes location in events
analytics.trackScreen('Store Locator');
// Event will include: city, state, country, lat, lng
```

### Remote Configuration (Dynamic Params) 🎛️
```typescript
// Get config values without app rebuild
const featureEnabled = analytics.getConfigBoolean('new_feature_enabled', false);
const apiTimeout = analytics.getConfigNumber('api_timeout', 5000);
const welcomeMessage = analytics.getConfigString('welcome_text', 'Hello!');

// Listen for config changes
analytics.onConfigChange('feature_flag', (value) => {
    console.log('Feature flag changed:', value);
});

// Set local config for testing
analytics.setLocalConfig('test_mode', true);
```

### Enhanced Device Info
```typescript
// Get comprehensive device context
const context = await analytics.getCurrentContext();
console.log(context);
// Returns: screen, location, device (30+ metrics), session, user, config
```

### Performance Monitoring
```typescript
// Track app start time
const startTime = Date.now();
// ... app initialization
analytics.trackPerformance('app_start_time', Date.now() - startTime);

// Track screen load time
analytics.trackScreenLoadTime('Dashboard', loadDuration);

// Track API response time
analytics.trackPerformance('api_response', duration, {
    endpoint: '/api/users',
    method: 'GET'
});
```

### Enhanced Crash Reporting with Context 💥
```typescript
// Log user actions (creates breadcrumbs)
analytics.logUserAction('tap_button', { button: 'submit' });
analytics.logUserAction('scroll_list', { position: 150 });

// Log network requests (for crash context)
analytics.logNetworkRequest('GET', '/api/products', 200, 342);

// Add custom crash data
analytics.setCustomCrashData('checkout_step', 3);
analytics.addCrashTag('payment');

// When crash occurs, report includes:
// - Last 100 user actions
// - Screen history
// - Network requests
// - Current location (city/state)
// - Device state (memory, battery, network)
// - AI-powered crash analysis
// - Suggested fixes
try {
    dangerousOperation();
} catch (error) {
    await analytics.reportEnhancedCrash(error);
}
```

### User Actions & Breadcrumbs
```typescript
// Track user interactions for crash analysis
analytics.logUserAction('search', { query: 'shoes', results: 45 });
analytics.logUserAction('filter_applied', { category: 'electronics' });
analytics.logUserAction('add_to_cart', { product_id: '123' });

// All actions are automatically included in crash reports
```

### AI Insights 🤖

The SDK automatically generates AI-powered insights:

```typescript
// Anomaly Detection - Automatic
// Detects unusual patterns: event frequency spikes, property value anomalies

// User Segmentation - Automatic
const segments = analytics.getUserSegments();
// Returns: power_users, active_users, casual_users, at_risk, dormant

// Performance Analysis - Automatic
const perfSummary = analytics.getPerformanceSummary();
// Returns: averages, p95, trends, degradation alerts
```

## SDK Architecture

```
mobile-analytics-sdk/
├── src/
│   ├── core/              # Core event tracking & session management
│   ├── ai/                # AI-powered features
│   │   ├── AnomalyDetector.ts
│   │   ├── UserSegmentation.ts
│   │   └── PerformanceAnalyzer.ts
│   ├── location/          # GPS & reverse geocoding
│   ├── config/            # Remote configuration
│   ├── device/            # Enhanced device info collection
│   ├── crash/             # Advanced crash reporting
│   ├── privacy/           # Encryption & anonymization
│   └── storage/           # Offline storage
├── ios/                   # iOS native implementation (Swift)
├── android/              # Android native implementation (Kotlin)
└── package.json
```

## Privacy & Security 🔐

- **Encryption**: AES encryption for sensitive data
- **Anonymization**: Hash user IDs and PII
- **Privacy Modes**:
  - `FULL`: Collect all data
  - `ANONYMIZED`: Hash user identifiers
  - `MINIMAL`: Essential data only
- **GDPR Compliant**: User consent management built-in

## AI Features Explained

### 1. Anomaly Detection
Automatically detects:
- Event frequency spikes/drops
- Unusual property values
- Pattern deviations

### 2. User Segmentation
Classifies users into:
- **Power Users**: High engagement (score ≥ 75)
- **Active Users**: Regular usage (score ≥ 50)
- **Casual Users**: Moderate engagement
- **At Risk**: Declining engagement
- **Dormant**: Inactive > 30 days

### 3. Performance Analysis
Monitors:
- App start time
- Screen load times
- API response times
- Frame rates
- Memory usage

Alerts on:
- Performance degradation
- Threshold violations
- Negative trends

## Configuration Options

```typescript
interface AnalyticsConfig {
  apiKey: string;                    // Required: Your API key
  endpoint?: string;                 // API endpoint URL
  enableAI?: boolean;                // Enable AI features (default: true)
  enableOfflineMode?: boolean;       // Queue events offline (default: true)
  batchSize?: number;                // Events per batch (default: 20)
  flushInterval?: number;            // Auto-flush interval ms (default: 10000)
  privacyMode?: PrivacyMode;         // Privacy level (default: FULL)
  enableCrashReporting?: boolean;    // Crash reporting (default: true)
  enablePerformanceMonitoring?: boolean; // Performance tracking (default: true)
  customUserId?: string;             // Custom user ID
}
```

## Example: Complete Integration

```typescript
import analytics from '@mobile-analytics/sdk';

// Initialize
await analytics.initialize({
    apiKey: 'YOUR_API_KEY',
    enableAI: true
});

// Enable location
await analytics.enableLocationTracking();

// Track user flow
analytics.trackScreen('Home');
analytics.logUserAction('view_products');

// Get remote config
const discountEnabled = analytics.getConfigBoolean('show_discount_banner', false);

// Track event with auto-location
analytics.trackEvent('product_viewed', {
    product_id: '123',
    price: 29.99
});
// Automatically includes: city, state, country, screen name, device info

// Handle errors
try {
    await processPayment();
} catch (error) {
    await analytics.reportEnhancedCrash(error);
    // Crash report includes:
    // - Stack trace + AI analysis
    // - User actions breadcrumbs
    // - Current location (city/state)
    // - Screen: 'Checkout'
    // - Device memory/battery state
    // - Network requests history
}
```

## Benefits

✅ **No App Rebuild Required** - Update params via remote config
✅ **Comprehensive Context** - Location, device, user actions in every crash
✅ **AI-Powered** - Automatic insights and anomaly detection
✅ **Privacy-First** - Built-in encryption and anonymization
✅ **Mobile-Optimized** - Offline support, battery-efficient
✅ **Cross-Platform** - iOS, Android, React Native
✅ **Production-Ready** - Error handling, retry logic, performance optimized

## License

MIT

## Support

For issues and questions: [GitHub Issues](https://github.com/your-org/mobile-analytics-sdk/issues)
