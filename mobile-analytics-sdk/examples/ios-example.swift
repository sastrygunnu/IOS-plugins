/**
 * iOS Usage Example
 */

import UIKit
import MobileAnalyticsSDK

class AppDelegate: UIResponder, UIApplicationDelegate {

    func application(_ application: UIApplication,
                    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {

        // Initialize Analytics
        initializeAnalytics()

        return true
    }

    private func initializeAnalytics() {
        let config = MobileAnalyticsSDK.AnalyticsConfig(
            apiKey: "YOUR_API_KEY",
            endpoint: "https://api.yourcompany.com",
            enableAI: true,
            enableOfflineMode: true,
            batchSize: 20,
            flushInterval: 10.0,
            privacyMode: .full,
            enableCrashReporting: true,
            enablePerformanceMonitoring: true
        )

        MobileAnalyticsSDK.shared.initialize(config: config) { success in
            print("Analytics initialized: \\(success)")
        }
    }
}

class ProductViewController: UIViewController {

    override func viewDidLoad() {
        super.viewDidLoad()

        // Track screen view
        MobileAnalyticsSDK.shared.trackScreenView("ProductDetails", properties: [
            "product_id": "123",
            "category": "electronics"
        ])
    }

    @IBAction func addToCartTapped(_ sender: UIButton) {
        // Track event
        MobileAnalyticsSDK.shared.trackEvent("add_to_cart", properties: [
            "product_id": "123",
            "quantity": 1,
            "price": 29.99
        ])
    }

    @IBAction func checkoutTapped(_ sender: UIButton) {
        let startTime = Date()

        // Process checkout
        processCheckout { [weak self] result in
            let duration = Date().timeIntervalSince(startTime) * 1000

            // Track performance
            MobileAnalyticsSDK.shared.trackPerformance(
                metricName: "checkout_duration",
                value: duration,
                context: ["result": result]
            )
        }
    }

    private func processCheckout(completion: @escaping (String) -> Void) {
        // Checkout logic
        completion("success")
    }
}

class LocationTrackingExample {

    func requestLocationPermission() {
        // Request location permissions first
        // Then enable tracking in analytics
    }

    func enableAnalyticsLocation() {
        // Location tracking is handled automatically
        // when permissions are granted

        MobileAnalyticsSDK.shared.trackEvent("store_locator_opened", properties: [
            "user_intent": "find_nearby_stores"
        ])

        // Event will automatically include:
        // - city
        // - state
        // - country
        // - latitude
        // - longitude
    }
}

class ErrorHandlingExample {

    func handleError() {
        do {
            try riskyOperation()
        } catch {
            // Report crash
            MobileAnalyticsSDK.shared.reportCrash(
                MobileAnalyticsSDK.CrashReport(
                    exception: "RuntimeError",
                    reason: error.localizedDescription,
                    stackTrace: Thread.callStackSymbols.joined(separator: "\\n")
                )
            )
        }
    }

    private func riskyOperation() throws {
        // Some operation that might fail
    }
}
