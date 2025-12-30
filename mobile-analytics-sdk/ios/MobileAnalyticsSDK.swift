/**
 * iOS Native Implementation - Mobile Analytics SDK
 * Swift wrapper for the analytics SDK with iOS-specific features
 */

import Foundation
import UIKit
import WebKit

@objc public class MobileAnalyticsSDK: NSObject {

    // MARK: - Properties

    public static let shared = MobileAnalyticsSDK()

    private var config: AnalyticsConfig?
    private var webView: WKWebView?
    private var isInitialized = false
    private var eventQueue: [Event] = []

    // MARK: - Configuration

    public struct AnalyticsConfig {
        let apiKey: String
        let endpoint: String?
        let enableAI: Bool
        let enableOfflineMode: Bool
        let batchSize: Int
        let flushInterval: TimeInterval
        let privacyMode: PrivacyMode
        let enableCrashReporting: Bool
        let enablePerformanceMonitoring: Bool

        public init(
            apiKey: String,
            endpoint: String? = nil,
            enableAI: Bool = true,
            enableOfflineMode: Bool = true,
            batchSize: Int = 20,
            flushInterval: TimeInterval = 10.0,
            privacyMode: PrivacyMode = .full,
            enableCrashReporting: Bool = true,
            enablePerformanceMonitoring: Bool = true
        ) {
            self.apiKey = apiKey
            self.endpoint = endpoint
            self.enableAI = enableAI
            self.enableOfflineMode = enableOfflineMode
            self.batchSize = batchSize
            self.flushInterval = flushInterval
            self.privacyMode = privacyMode
            self.enableCrashReporting = enableCrashReporting
            self.enablePerformanceMonitoring = enablePerformanceMonitoring
        }
    }

    public enum PrivacyMode: String {
        case full
        case anonymized
        case minimal
    }

    // MARK: - Initialization

    private override init() {
        super.init()
    }

    @objc public func initialize(config: AnalyticsConfig, completion: @escaping (Bool) -> Void) {
        self.config = config

        // Collect device info
        let deviceInfo = collectDeviceInfo()
        let appInfo = collectAppInfo()

        // Initialize JavaScript bridge
        setupWebView { [weak self] success in
            guard let self = self, success else {
                completion(false)
                return
            }

            // Initialize SDK via JavaScript
            let initScript = """
            import('MobileAnalytics').then(module => {
                const analytics = module.default;
                analytics.initialize({
                    apiKey: '\(config.apiKey)',
                    endpoint: '\(config.endpoint ?? "")',
                    enableAI: \(config.enableAI),
                    enableOfflineMode: \(config.enableOfflineMode),
                    batchSize: \(config.batchSize),
                    flushInterval: \(Int(config.flushInterval * 1000)),
                    privacyMode: '\(config.privacyMode.rawValue)',
                    enableCrashReporting: \(config.enableCrashReporting),
                    enablePerformanceMonitoring: \(config.enablePerformanceMonitoring)
                }).then(() => {
                    analytics.setDeviceInfo(\(deviceInfo.toJSON()));
                    analytics.setAppInfo(\(appInfo.toJSON()));
                    window.webkit.messageHandlers.analyticsCallback.postMessage({
                        type: 'initialized',
                        success: true
                    });
                });
            });
            """

            self.webView?.evaluateJavaScript(initScript) { _, error in
                if let error = error {
                    print("Analytics initialization error: \(error)")
                    completion(false)
                } else {
                    self.isInitialized = true
                    self.setupLifecycleObservers()
                    if config.enableCrashReporting {
                        self.setupCrashReporting()
                    }
                    completion(true)
                }
            }
        }
    }

    // MARK: - WebView Setup

    private func setupWebView(completion: @escaping (Bool) -> Void) {
        let config = WKWebViewConfiguration()
        let contentController = WKUserContentController()

        // Add message handler
        contentController.add(self, name: "analyticsCallback")

        config.userContentController = contentController

        webView = WKWebView(frame: .zero, configuration: config)

        // Load SDK bundle
        if let bundlePath = Bundle.main.path(forResource: "mobile-analytics-sdk", ofType: "js") {
            do {
                let jsCode = try String(contentsOfFile: bundlePath)
                webView?.evaluateJavaScript(jsCode) { _, error in
                    completion(error == nil)
                }
            } catch {
                print("Failed to load SDK bundle: \(error)")
                completion(false)
            }
        } else {
            completion(false)
        }
    }

    // MARK: - Event Tracking

    @objc public func trackEvent(_ eventName: String, properties: [String: Any]? = nil) {
        guard isInitialized else {
            print("Analytics SDK not initialized")
            return
        }

        let propertiesJSON = properties != nil ? toJSON(properties!) : "{}"

        let script = """
        import('MobileAnalytics').then(module => {
            module.default.trackEvent('\(eventName)', \(propertiesJSON));
        });
        """

        webView?.evaluateJavaScript(script, completionHandler: nil)
    }

    @objc public func trackScreenView(_ screenName: String, properties: [String: Any]? = nil) {
        var props = properties ?? [:]
        props["screen_name"] = screenName
        trackEvent("screen_view", properties: props)
    }

    // MARK: - Performance Tracking

    @objc public func trackPerformance(metricName: String, value: Double, context: [String: Any]? = nil) {
        guard isInitialized else { return }

        let contextJSON = context != nil ? toJSON(context!) : "{}"

        let script = """
        import('MobileAnalytics').then(module => {
            module.default.trackPerformance('\(metricName)', \(value), \(contextJSON));
        });
        """

        webView?.evaluateJavaScript(script, completionHandler: nil)
    }

    @objc public func trackAppStartTime(_ duration: TimeInterval) {
        trackPerformance(metricName: "app_start_time", value: duration * 1000)
    }

    @objc public func trackScreenLoadTime(_ screenName: String, duration: TimeInterval) {
        trackPerformance(
            metricName: "screen_load_time",
            value: duration * 1000,
            context: ["screen": screenName]
        )
    }

    // MARK: - Device Info Collection

    private func collectDeviceInfo() -> DeviceInfo {
        let device = UIDevice.current
        let screen = UIScreen.main

        return DeviceInfo(
            platform: "ios",
            osVersion: device.systemVersion,
            deviceModel: deviceModelName(),
            manufacturer: "Apple",
            screenResolution: "\(Int(screen.bounds.width))x\(Int(screen.bounds.height))",
            locale: Locale.current.identifier,
            timezone: TimeZone.current.identifier,
            networkType: getNetworkType(),
            batteryLevel: device.batteryLevel >= 0 ? Double(device.batteryLevel * 100) : nil,
            availableMemory: getAvailableMemory()
        )
    }

    private func collectAppInfo() -> AppInfo {
        let bundle = Bundle.main

        return AppInfo(
            appVersion: bundle.infoDictionary?["CFBundleShortVersionString"] as? String ?? "unknown",
            appBuild: bundle.infoDictionary?["CFBundleVersion"] as? String ?? "unknown",
            appId: bundle.bundleIdentifier ?? "unknown"
        )
    }

    private func deviceModelName() -> String {
        var systemInfo = utsname()
        uname(&systemInfo)
        let machineMirror = Mirror(reflecting: systemInfo.machine)
        let identifier = machineMirror.children.reduce("") { identifier, element in
            guard let value = element.value as? Int8, value != 0 else { return identifier }
            return identifier + String(UnicodeScalar(UInt8(value)))
        }
        return identifier
    }

    private func getNetworkType() -> String {
        // Simplified network type detection
        // In production, use Network framework
        return "wifi" // or "cellular", "none"
    }

    private func getAvailableMemory() -> Double? {
        var taskInfo = mach_task_basic_info()
        var count = mach_msg_type_number_t(MemoryLayout<mach_task_basic_info>.size)/4
        let kerr: kern_return_t = withUnsafeMutablePointer(to: &taskInfo) {
            $0.withMemoryRebound(to: integer_t.self, capacity: 1) {
                task_info(mach_task_self_, task_flavor_t(MACH_TASK_BASIC_INFO), $0, &count)
            }
        }

        if kerr == KERN_SUCCESS {
            return Double(taskInfo.resident_size) / 1024.0 / 1024.0 // MB
        }
        return nil
    }

    // MARK: - Crash Reporting

    private func setupCrashReporting() {
        NSSetUncaughtExceptionHandler { exception in
            let crashReport = CrashReport(
                exception: exception.name.rawValue,
                reason: exception.reason ?? "Unknown",
                stackTrace: exception.callStackSymbols.joined(separator: "\n")
            )

            MobileAnalyticsSDK.shared.reportCrash(crashReport)
        }
    }

    @objc public func reportCrash(_ crash: CrashReport) {
        let script = """
        import('MobileAnalytics').then(module => {
            module.default.reportCrash(
                '\(crash.exception)',
                '\(crash.stackTrace.replacingOccurrences(of: "\n", with: "\\n"))',
                { reason: '\(crash.reason)' }
            );
        });
        """

        webView?.evaluateJavaScript(script, completionHandler: nil)
    }

    // MARK: - Lifecycle

    private func setupLifecycleObservers() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appDidEnterBackground),
            name: UIApplication.didEnterBackgroundNotification,
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appWillEnterForeground),
            name: UIApplication.willEnterForegroundNotification,
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appWillTerminate),
            name: UIApplication.willTerminateNotification,
            object: nil
        )
    }

    @objc private func appDidEnterBackground() {
        trackEvent("app_background")
        flush()
    }

    @objc private func appWillEnterForeground() {
        trackEvent("app_foreground")
    }

    @objc private func appWillTerminate() {
        trackEvent("app_terminate")
        flush()
    }

    @objc public func flush() {
        let script = """
        import('MobileAnalytics').then(module => {
            module.default.flush();
        });
        """

        webView?.evaluateJavaScript(script, completionHandler: nil)
    }

    // MARK: - User Management

    @objc public func setUserId(_ userId: String) {
        let script = """
        import('MobileAnalytics').then(module => {
            module.default.setUserId('\(userId)');
        });
        """

        webView?.evaluateJavaScript(script, completionHandler: nil)
    }

    // MARK: - Helper Structures

    public struct DeviceInfo {
        let platform: String
        let osVersion: String
        let deviceModel: String
        let manufacturer: String
        let screenResolution: String
        let locale: String
        let timezone: String
        let networkType: String
        let batteryLevel: Double?
        let availableMemory: Double?

        func toJSON() -> String {
            var json = """
            {
                "platform": "\(platform)",
                "osVersion": "\(osVersion)",
                "deviceModel": "\(deviceModel)",
                "manufacturer": "\(manufacturer)",
                "screenResolution": "\(screenResolution)",
                "locale": "\(locale)",
                "timezone": "\(timezone)",
                "networkType": "\(networkType)"
            """

            if let battery = batteryLevel {
                json += ""","batteryLevel": \(battery)"""
            }

            if let memory = availableMemory {
                json += ""","availableMemory": \(memory)"""
            }

            json += "}"
            return json
        }
    }

    public struct AppInfo {
        let appVersion: String
        let appBuild: String
        let appId: String

        func toJSON() -> String {
            return """
            {
                "appVersion": "\(appVersion)",
                "appBuild": "\(appBuild)",
                "appId": "\(appId)"
            }
            """
        }
    }

    public struct CrashReport {
        let exception: String
        let reason: String
        let stackTrace: String
    }

    // MARK: - Helpers

    private func toJSON(_ dict: [String: Any]) -> String {
        guard let jsonData = try? JSONSerialization.data(withJSONObject: dict),
              let jsonString = String(data: jsonData, encoding: .utf8) else {
            return "{}"
        }
        return jsonString
    }
}

// MARK: - WKScriptMessageHandler

extension MobileAnalyticsSDK: WKScriptMessageHandler {
    public func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "analyticsCallback",
              let body = message.body as? [String: Any] else {
            return
        }

        // Handle callbacks from JavaScript
        if let type = body["type"] as? String {
            switch type {
            case "initialized":
                print("Analytics SDK initialized successfully")
            case "insight":
                // Handle AI insights
                if let insightData = body["data"] as? [String: Any] {
                    handleInsight(insightData)
                }
            default:
                break
            }
        }
    }

    private func handleInsight(_ data: [String: Any]) {
        // Custom insight handling
        print("AI Insight received: \(data)")
    }
}
