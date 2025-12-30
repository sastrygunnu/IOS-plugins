/**
 * Basic Usage Example
 */

import analytics from '@mobile-analytics/sdk';

async function initializeAnalytics() {
  // Initialize the SDK
  await analytics.initialize({
    apiKey: 'YOUR_API_KEY_HERE',
    endpoint: 'https://api.yourcompany.com',
    enableAI: true,
    enableOfflineMode: true,
    enableCrashReporting: true,
    enablePerformanceMonitoring: true,
    privacyMode: 'full' as any
  });

  console.log('Analytics SDK initialized');
}

async function trackUserJourney() {
  // Set user ID
  analytics.setUserId('user_12345');

  // Track screen views
  analytics.trackScreen('HomeScreen');

  // Track user actions
  analytics.logUserAction('view_product', {
    product_id: 'prod_123',
    product_name: 'Awesome Product'
  });

  analytics.trackEvent('add_to_cart', {
    product_id: 'prod_123',
    quantity: 2,
    price: 29.99
  });

  // Track navigation
  analytics.trackScreen('CartScreen');

  analytics.logUserAction('proceed_to_checkout');

  // Track screen again
  analytics.trackScreen('CheckoutScreen');
}

async function useLocationFeatures() {
  // Enable location tracking
  const enabled = await analytics.enableLocationTracking();

  if (enabled) {
    // Get current location with city/state
    const location = await analytics.getCurrentLocation();

    if (location) {
      console.log(`User location: ${location.city}, ${location.state}`);
      console.log(`Coordinates: ${location.latitude}, ${location.longitude}`);
    }
  }

  // Events now automatically include location data
  analytics.trackEvent('store_search', {
    search_term: 'electronics'
  });
  // This event will include: city, state, country, lat, lng
}

async function useRemoteConfig() {
  // Get remote config values (no app rebuild needed)
  const showNewFeature = analytics.getConfigBoolean('new_feature_enabled', false);
  const apiTimeout = analytics.getConfigNumber('api_timeout_ms', 5000);
  const welcomeText = analytics.getConfigString('welcome_message', 'Welcome!');

  console.log('Show new feature:', showNewFeature);
  console.log('API timeout:', apiTimeout);
  console.log('Welcome text:', welcomeText);

  // Listen for config changes
  const unsubscribe = analytics.onConfigChange('new_feature_enabled', (value) => {
    console.log('Feature flag changed:', value);
    // Update UI accordingly
  });

  // Refresh config manually
  await analytics.refreshConfig();

  // Clean up listener
  // unsubscribe();
}

async function trackPerformance() {
  // Track app start time
  const startTime = Date.now();
  // ... app initialization
  const duration = Date.now() - startTime;
  analytics.trackPerformance('app_start_time', duration);

  // Track screen load time
  const screenLoadStart = Date.now();
  // ... load screen data
  const loadDuration = Date.now() - screenLoadStart;
  analytics.trackPerformance('screen_load_time', loadDuration, {
    screen: 'Dashboard'
  });

  // Track API response time
  const apiStart = Date.now();
  await fetch('https://api.example.com/data');
  const apiDuration = Date.now() - apiStart;
  analytics.trackPerformance('api_response_time', apiDuration, {
    endpoint: '/data',
    method: 'GET'
  });
}

async function handleCrashes() {
  // Set custom crash data
  analytics.setCustomCrashData('checkout_step', 3);
  analytics.setCustomCrashData('cart_value', 149.99);
  analytics.addCrashTag('payment');

  // Log user actions for context
  analytics.logUserAction('enter_payment_info');
  analytics.logUserAction('click_submit');

  try {
    // Simulate error
    throw new Error('Payment processing failed');
  } catch (error: any) {
    // Report crash with full context
    await analytics.reportEnhancedCrash(error);

    // Crash report includes:
    // - Exception & stack trace
    // - AI analysis & suggested fix
    // - User actions (breadcrumbs)
    // - Current screen
    // - Location (city/state)
    // - Device state (memory, battery, network)
    // - Custom data & tags
  }
}

async function getInsights() {
  // Get user segmentation
  const segments = analytics.getUserSegments();
  console.log('User segments:', segments);

  // Get performance summary
  const perfSummary = analytics.getPerformanceSummary();
  console.log('Performance summary:', perfSummary);

  // Get current context
  const context = await analytics.getCurrentContext();
  console.log('Current context:', context);
  // Returns: screen, location, device (30+ metrics), session, user, config
}

// Run examples
async function main() {
  await initializeAnalytics();
  await trackUserJourney();
  await useLocationFeatures();
  await useRemoteConfig();
  await trackPerformance();
  await handleCrashes();
  await getInsights();
}

main().catch(console.error);
