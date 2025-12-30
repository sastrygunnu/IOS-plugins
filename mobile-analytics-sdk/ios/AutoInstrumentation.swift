/**
 * Auto-Instrumentation for iOS
 * Automatically tracks events without manual code
 */

import UIKit
import Foundation

public class AutoInstrumentation {

    public static let shared = AutoInstrumentation()

    private var isEnabled = false
    private var analytics: MobileAnalyticsSDK?

    private init() {}

    /**
     * Enable auto-instrumentation
     */
    public func enable(analytics: MobileAnalyticsSDK) {
        guard !isEnabled else { return }

        self.analytics = analytics
        self.isEnabled = true

        // Hook into UIKit events
        swizzleViewControllerMethods()
        swizzleButtonActions()
        swizzleTableViewMethods()
        swizzleCollectionViewMethods()
        swizzleTextFieldMethods()
        hookNetworkRequests()
        observeAppLifecycle()
    }

    // MARK: - Screen Tracking

    private func swizzleViewControllerMethods() {
        // Auto-track screen views when view controller appears
        let originalSelector = #selector(UIViewController.viewDidAppear(_:))
        let swizzledSelector = #selector(UIViewController.auto_viewDidAppear(_:))

        guard let originalMethod = class_getInstanceMethod(UIViewController.self, originalSelector),
              let swizzledMethod = class_getInstanceMethod(UIViewController.self, swizzledSelector) else {
            return
        }

        method_exchangeImplementations(originalMethod, swizzledMethod)
    }

    // MARK: - Button Tracking

    private func swizzleButtonActions() {
        // Auto-track button taps
        let originalSelector = #selector(UIControl.sendAction(_:to:for:))
        let swizzledSelector = #selector(UIControl.auto_sendAction(_:to:for:))

        guard let originalMethod = class_getInstanceMethod(UIControl.self, originalSelector),
              let swizzledMethod = class_getInstanceMethod(UIControl.self, swizzledSelector) else {
            return
        }

        method_exchangeImplementations(originalMethod, swizzledMethod)
    }

    // MARK: - TableView Tracking

    private func swizzleTableViewMethods() {
        // Auto-track table view selections
        let originalSelector = #selector(UITableView.delegate?.tableView(_:didSelectRowAt:))
        let swizzledSelector = #selector(UITableView.auto_didSelectRow(_:at:))

        // Implementation would hook into tableView didSelectRowAt
    }

    // MARK: - CollectionView Tracking

    private func swizzleCollectionViewMethods() {
        // Auto-track collection view selections
        // Similar to tableView tracking
    }

    // MARK: - TextField Tracking

    private func swizzleTextFieldMethods() {
        // Auto-track text field interactions
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(textFieldDidBeginEditing),
            name: UITextField.textDidBeginEditingNotification,
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(textFieldDidEndEditing),
            name: UITextField.textDidEndEditingNotification,
            object: nil
        )
    }

    @objc private func textFieldDidBeginEditing(_ notification: Notification) {
        guard let textField = notification.object as? UITextField else { return }

        analytics?.trackEvent("text_field_focus", properties: [
            "placeholder": textField.placeholder ?? "",
            "auto_tracked": true
        ])
    }

    @objc private func textFieldDidEndEditing(_ notification: Notification) {
        guard let textField = notification.object as? UITextField else { return }

        analytics?.trackEvent("text_field_blur", properties: [
            "placeholder": textField.placeholder ?? "",
            "has_value": !(textField.text?.isEmpty ?? true),
            "auto_tracked": true
        ])
    }

    // MARK: - Network Tracking

    private func hookNetworkRequests() {
        // Swizzle URLSession methods to auto-track network requests
        let originalSelector = #selector(URLSessionTask.resume)
        let swizzledSelector = #selector(URLSessionTask.auto_resume)

        guard let originalMethod = class_getInstanceMethod(URLSessionTask.self, originalSelector),
              let swizzledMethod = class_getInstanceMethod(URLSessionTask.self, swizzledSelector) else {
            return
        }

        method_exchangeImplementations(originalMethod, swizzledMethod)
    }

    // MARK: - App Lifecycle

    private func observeAppLifecycle() {
        // Track app lifecycle automatically
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appDidBecomeActive),
            name: UIApplication.didBecomeActiveNotification,
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appWillResignActive),
            name: UIApplication.willResignActiveNotification,
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(appDidEnterBackground),
            name: UIApplication.didEnterBackgroundNotification,
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(memoryWarning),
            name: UIApplication.didReceiveMemoryWarningNotification,
            object: nil
        )
    }

    @objc private func appDidBecomeActive() {
        analytics?.trackEvent("app_became_active", properties: ["auto_tracked": true])
    }

    @objc private func appWillResignActive() {
        analytics?.trackEvent("app_will_resign_active", properties: ["auto_tracked": true])
    }

    @objc private func appDidEnterBackground() {
        analytics?.trackEvent("app_entered_background", properties: ["auto_tracked": true])
    }

    @objc private func memoryWarning() {
        analytics?.trackEvent("memory_warning", properties: [
            "auto_tracked": true,
            "timestamp": Date().timeIntervalSince1970
        ])
    }
}

// MARK: - UIViewController Extension

extension UIViewController {
    @objc func auto_viewDidAppear(_ animated: Bool) {
        // Call original method
        self.auto_viewDidAppear(animated)

        // Track screen view automatically
        let screenName = String(describing: type(of: self))
            .replacingOccurrences(of: "ViewController", with: "")
            .replacingOccurrences(of: "Controller", with: "")

        MobileAnalyticsSDK.shared.trackScreenView(screenName, properties: [
            "auto_tracked": true,
            "class_name": String(describing: type(of: self))
        ])
    }
}

// MARK: - UIControl Extension

extension UIControl {
    @objc func auto_sendAction(_ action: Selector, to target: Any?, for event: UIEvent?) {
        // Call original method
        self.auto_sendAction(action, to: target, for: event)

        // Track button/control interaction
        var eventName = "unknown_tap"
        var properties: [String: Any] = ["auto_tracked": true]

        if let button = self as? UIButton {
            eventName = "button_tap"
            properties["button_title"] = button.currentTitle ?? ""
            properties["button_type"] = String(describing: type(of: button))
        } else if let switchControl = self as? UISwitch {
            eventName = "switch_toggle"
            properties["switch_state"] = switchControl.isOn
        } else if let slider = self as? UISlider {
            eventName = "slider_change"
            properties["slider_value"] = slider.value
        } else if let segmented = self as? UISegmentedControl {
            eventName = "segment_change"
            properties["selected_index"] = segmented.selectedSegmentIndex
        }

        MobileAnalyticsSDK.shared.trackEvent(eventName, properties: properties)
    }
}

// MARK: - URLSessionTask Extension

extension URLSessionTask {
    @objc func auto_resume() {
        // Track network request start
        let startTime = Date()

        if let request = self.originalRequest {
            let eventProperties: [String: Any] = [
                "url": request.url?.absoluteString ?? "",
                "method": request.httpMethod ?? "GET",
                "auto_tracked": true
            ]

            MobileAnalyticsSDK.shared.trackEvent("network_request_start", properties: eventProperties)

            // Track completion
            let observation = self.observe(\.state) { task, _ in
                if task.state == .completed {
                    let duration = Date().timeIntervalSince(startTime) * 1000

                    var completionProperties = eventProperties
                    completionProperties["duration_ms"] = duration

                    if let httpResponse = task.response as? HTTPURLResponse {
                        completionProperties["status_code"] = httpResponse.statusCode
                        completionProperties["success"] = (200...299).contains(httpResponse.statusCode)
                    }

                    MobileAnalyticsSDK.shared.trackEvent("network_request_complete", properties: completionProperties)
                }
            }
        }

        // Call original method
        self.auto_resume()
    }
}
