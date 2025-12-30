/**
 * Enhanced Mobile Analytics SDK with Advanced Features
 * Includes location tracking, remote config, enhanced crash reporting
 */

import { MobileAnalytics } from './MobileAnalytics';
import { LocationData } from './location/LocationTracker';

export class EnhancedMobileAnalytics extends MobileAnalytics {
  /**
   * Enable location tracking
   */
  public async enableLocationTracking(continuous: boolean = false): Promise<boolean> {
    const hasPermission = await (this as any).locationTracker.requestPermissions();

    if (!hasPermission) {
      console.warn('Location permission denied');
      return false;
    }

    if (continuous) {
      (this as any).locationTracker.startTracking((location: LocationData) => {
        (this as any).currentLocation = location;
        this.trackEvent('location_update', {
          latitude: location.latitude,
          longitude: location.longitude,
          city: location.city,
          state: location.state,
          country: location.country
        });
      });
    } else {
      const location = await (this as any).locationTracker.getCurrentLocation();
      if (location) {
        (this as any).currentLocation = location;
      }
      return !!location;
    }

    return true;
  }

  /**
   * Get current location with city/state
   */
  public async getCurrentLocation(): Promise<LocationData | null> {
    const location = await (this as any).locationTracker.getCurrentLocation();
    if (location) {
      (this as any).currentLocation = location;
    }
    return location;
  }

  /**
   * Track screen with automatic screen name
   */
  public trackScreen(screenName: string, properties?: Record<string, any>): void {
    const previousScreen = (this as any).currentScreen;
    (this as any).currentScreen = screenName;

    // Log navigation for crash reporter
    if (previousScreen) {
      (this as any).crashReporter.logNavigation(previousScreen, screenName);
    }

    // Track screen view with location data
    const props: Record<string, any> = {
      ...properties,
      previous_screen: previousScreen
    };

    // Add location data if available
    if ((this as any).currentLocation) {
      const loc = (this as any).currentLocation;
      props.city = loc.city;
      props.state = loc.state;
      props.country = loc.country;
      props.latitude = loc.latitude;
      props.longitude = loc.longitude;
    }

    this.trackScreenView(screenName, props);
  }

  /**
   * Log user action (for crash breadcrumbs)
   */
  public logUserAction(action: string, data?: Record<string, any>): void {
    (this as any).crashReporter.logUserAction(action, data);

    // Also track as event
    this.trackEvent('user_action', {
      action,
      ...data
    });
  }

  /**
   * Log network request (for crash breadcrumbs)
   */
  public logNetworkRequest(
    method: string,
    url: string,
    status?: number,
    duration?: number
  ): void {
    (this as any).crashReporter.logNetworkRequest(method, url, status, duration);
  }

  /**
   * Set custom crash data
   */
  public setCustomCrashData(key: string, value: any): void {
    (this as any).crashReporter.setCustomData(key, value);
  }

  /**
   * Add crash tag
   */
  public addCrashTag(tag: string): void {
    (this as any).crashReporter.addTag(tag);
  }

  /**
   * Get remote config value (dynamic params without rebuild)
   */
  public getConfig<T = any>(key: string, defaultValue?: T): T {
    return (this as any).remoteConfig.get(key, defaultValue);
  }

  /**
   * Get string config
   */
  public getConfigString(key: string, defaultValue: string = ''): string {
    return (this as any).remoteConfig.getString(key, defaultValue);
  }

  /**
   * Get number config
   */
  public getConfigNumber(key: string, defaultValue: number = 0): number {
    return (this as any).remoteConfig.getNumber(key, defaultValue);
  }

  /**
   * Get boolean config
   */
  public getConfigBoolean(key: string, defaultValue: boolean = false): boolean {
    return (this as any).remoteConfig.getBoolean(key, defaultValue);
  }

  /**
   * Get JSON config
   */
  public getConfigJSON<T = any>(key: string, defaultValue?: T): T {
    return (this as any).remoteConfig.getJSON(key, defaultValue);
  }

  /**
   * Listen for config changes
   */
  public onConfigChange(key: string, callback: (value: any) => void): () => void {
    return (this as any).remoteConfig.onChange(key, callback);
  }

  /**
   * Refresh remote config
   */
  public async refreshConfig(): Promise<void> {
    await (this as any).remoteConfig.fetchConfig();
  }

  /**
   * Get all config values
   */
  public getAllConfig(): Record<string, any> {
    return (this as any).remoteConfig.getAll();
  }

  /**
   * Set local config (for testing)
   */
  public setLocalConfig(key: string, value: any): void {
    (this as any).remoteConfig.set(key, value);
  }

  /**
   * Report enhanced crash with all context
   */
  public async reportEnhancedCrash(error: Error): Promise<void> {
    const enhancedDeviceInfo = await (this as any).deviceInfoCollector.collect();
    const session = (this as any).sessionManager.getSession();

    const crashReport = await (this as any).crashReporter.createCrashReport(error, {
      deviceInfo: enhancedDeviceInfo,
      appVersion: (this as any).appInfo?.appVersion || 'unknown',
      appBuild: (this as any).appInfo?.appBuild || 'unknown',
      appState: 'foreground',
      sessionId: session.sessionId,
      userId: (this as any).userId,
      currentScreen: (this as any).currentScreen,
      location: (this as any).currentLocation
    });

    // Track crash with all details
    this.trackEvent('enhanced_crash', {
      crash_id: crashReport.crashId,
      exception: crashReport.exception,
      message: crashReport.message,
      current_screen: crashReport.currentScreen,
      city: crashReport.location?.city,
      state: crashReport.location?.state,
      device_model: crashReport.deviceInfo.deviceModel,
      os_version: crashReport.deviceInfo.osVersion,
      available_memory: crashReport.availableMemoryAtCrash,
      breadcrumb_count: crashReport.breadcrumbs.length,
      ai_analysis: crashReport.aiAnalysis,
      custom_data: crashReport.customData,
      tags: crashReport.tags
    });

    // Save crash report
    await (this as any).storage.saveCrashReport(crashReport);
  }

  /**
   * Get device fingerprint for unique identification
   */
  public async getDeviceFingerprint(): Promise<string | undefined> {
    const deviceInfo = await (this as any).deviceInfoCollector.collect();
    return deviceInfo.deviceFingerprint;
  }

  /**
   * Check if device is low-end
   */
  public async isLowEndDevice(): Promise<boolean> {
    return await (this as any).deviceInfoCollector.isLowEndDevice();
  }

  /**
   * Get all tracked data for current context
   */
  public async getCurrentContext(): Promise<Record<string, any>> {
    const location = (this as any).currentLocation;
    const deviceInfo = await (this as any).deviceInfoCollector.collect();
    const session = (this as any).sessionManager.getSession();

    return {
      // Screen
      current_screen: (this as any).currentScreen,

      // Location
      location: location ? {
        city: location.city,
        state: location.state,
        country: location.country,
        latitude: location.latitude,
        longitude: location.longitude
      } : null,

      // Device
      device: {
        model: deviceInfo.deviceModel,
        os_version: deviceInfo.osVersion,
        platform: deviceInfo.platform,
        is_low_end: await this.isLowEndDevice(),
        battery_level: deviceInfo.batteryLevel,
        network_type: deviceInfo.networkType
      },

      // Session
      session: {
        session_id: session.sessionId,
        duration: (this as any).sessionManager.getSessionDuration(),
        event_count: session.eventCount
      },

      // User
      user_id: (this as any).userId,

      // Config
      remote_config: this.getAllConfig()
    };
  }
}

// Export singleton instance
export default new EnhancedMobileAnalytics();
