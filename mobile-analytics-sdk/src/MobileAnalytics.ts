/**
 * Main Mobile Analytics SDK
 * Cross-platform analytics with AI-powered insights
 */

import { v4 as uuidv4 } from 'uuid';
import {
  AnalyticsConfig,
  AnalyticsEvent,
  DeviceInfo,
  AppInfo,
  AIInsight,
  PerformanceMetric,
  CrashReport
} from './core/types';
import { EventQueue } from './core/EventQueue';
import { SessionManager } from './core/SessionManager';
import { AnomalyDetector } from './ai/AnomalyDetector';
import { UserSegmentation } from './ai/UserSegmentation';
import { PerformanceAnalyzer } from './ai/PerformanceAnalyzer';
import { DataEncryption } from './privacy/DataEncryption';
import { StorageManager } from './storage/StorageManager';
import { LocationTracker, LocationData } from './location/LocationTracker';
import { RemoteConfig } from './config/RemoteConfig';
import { EnhancedDeviceInfoCollector } from './device/EnhancedDeviceInfo';
import { EnhancedCrashReporter } from './crash/EnhancedCrashReporter';

export class MobileAnalytics {
  private config: AnalyticsConfig;
  private eventQueue: EventQueue;
  private sessionManager: SessionManager;
  private anomalyDetector?: AnomalyDetector;
  private userSegmentation?: UserSegmentation;
  private performanceAnalyzer?: PerformanceAnalyzer;
  private encryption?: DataEncryption;
  private storage: StorageManager;
  private deviceInfo?: DeviceInfo;
  private appInfo?: AppInfo;
  private userId?: string;
  private isInitialized: boolean = false;

  // Enhanced features
  private locationTracker: LocationTracker;
  private remoteConfig: RemoteConfig;
  private deviceInfoCollector: EnhancedDeviceInfoCollector;
  private crashReporter: EnhancedCrashReporter;
  private currentLocation?: LocationData;
  private currentScreen?: string;

  constructor() {
    this.eventQueue = new EventQueue();
    this.sessionManager = new SessionManager();
    this.storage = new StorageManager();
    this.config = { apiKey: '' };
    this.locationTracker = new LocationTracker();
    this.remoteConfig = new RemoteConfig();
    this.deviceInfoCollector = new EnhancedDeviceInfoCollector();
    this.crashReporter = new EnhancedCrashReporter();
  }

  /**
   * Initialize the SDK
   */
  public async initialize(config: AnalyticsConfig): Promise<void> {
    this.config = config;
    this.userId = config.customUserId;

    // Initialize remote config for dynamic params
    if (config.endpoint) {
      this.remoteConfig = new RemoteConfig(
        `${config.endpoint}/config`,
        config.apiKey
      );
      await this.remoteConfig.initialize();
    }

    // Collect enhanced device info
    const enhancedDeviceInfo = await this.deviceInfoCollector.collect();

    // Setup event queue
    this.eventQueue = new EventQueue(
      config.batchSize || 20,
      config.flushInterval || 10000
    );

    // Setup AI features if enabled
    if (config.enableAI !== false) {
      this.anomalyDetector = new AnomalyDetector();
      this.userSegmentation = new UserSegmentation();
      this.performanceAnalyzer = new PerformanceAnalyzer();
    }

    // Setup encryption for privacy
    this.encryption = new DataEncryption(config.apiKey);

    // Start session
    this.sessionManager.startSession();

    // Setup session end callback
    this.sessionManager.onSessionEnd((session) => {
      this.trackEvent('session_end', {
        duration: session.duration,
        eventCount: session.eventCount,
        screenViews: session.screenViews.length
      });
    });

    // Restore offline events
    if (config.enableOfflineMode !== false) {
      await this.restoreOfflineEvents();
    }

    this.isInitialized = true;
  }

  /**
   * Set device information
   */
  public setDeviceInfo(deviceInfo: DeviceInfo): void {
    this.deviceInfo = deviceInfo;
  }

  /**
   * Set app information
   */
  public setAppInfo(appInfo: AppInfo): void {
    this.appInfo = appInfo;
  }

  /**
   * Set user ID
   */
  public setUserId(userId: string): void {
    this.userId = userId;
  }

  /**
   * Track an event
   */
  public async trackEvent(
    eventName: string,
    properties?: Record<string, any>
  ): Promise<void> {
    if (!this.isInitialized) {
      console.warn('MobileAnalytics: SDK not initialized');
      return;
    }

    const session = this.sessionManager.getSession();
    this.sessionManager.updateActivity();

    const event: AnalyticsEvent = {
      eventId: uuidv4(),
      eventName,
      timestamp: Date.now(),
      userId: this.userId,
      sessionId: session.sessionId,
      properties,
      deviceInfo: this.deviceInfo,
      appInfo: this.appInfo
    };

    // Add to queue
    this.eventQueue.enqueue(event);

    // Process with AI features
    if (this.config.enableAI !== false) {
      await this.processEventWithAI(event);
    }

    // Persist if offline mode enabled
    if (this.config.enableOfflineMode !== false) {
      await this.storage.saveEvents(this.eventQueue.getAllEvents());
    }

    // Flush if needed
    if (this.eventQueue.size() >= (this.config.batchSize || 20)) {
      await this.flush();
    }
  }

  /**
   * Track screen view
   */
  public trackScreenView(screenName: string, properties?: Record<string, any>): void {
    this.sessionManager.addScreenView(screenName);
    this.trackEvent('screen_view', {
      screen_name: screenName,
      ...properties
    });
  }

  /**
   * Track performance metric
   */
  public trackPerformance(metricName: string, value: number, context?: Record<string, any>): void {
    if (!this.performanceAnalyzer) {
      return;
    }

    const metric: PerformanceMetric = {
      metricName,
      value,
      timestamp: Date.now(),
      context
    };

    const insights = this.performanceAnalyzer.trackMetric(metric);

    // Track performance event
    this.trackEvent('performance_metric', {
      metric_name: metricName,
      value,
      ...context
    });

    // Handle insights
    if (insights.length > 0) {
      this.handleInsights(insights);
    }
  }

  /**
   * Report crash
   */
  public async reportCrash(
    exception: string,
    stackTrace: string,
    context?: Record<string, any>
  ): Promise<void> {
    const crashReport: CrashReport = {
      crashId: uuidv4(),
      timestamp: Date.now(),
      exception,
      stackTrace,
      deviceInfo: this.deviceInfo!,
      appInfo: this.appInfo!,
      aiAnalysis: await this.analyzeCrash(exception, stackTrace)
    };

    this.trackEvent('app_crash', {
      crash_id: crashReport.crashId,
      exception,
      ai_analysis: crashReport.aiAnalysis,
      ...context
    });

    await this.storage.saveCrashReport(crashReport);
  }

  /**
   * Process event with AI features
   */
  private async processEventWithAI(event: AnalyticsEvent): Promise<void> {
    const insights: AIInsight[] = [];

    // Anomaly detection
    if (this.anomalyDetector) {
      const anomalies = await this.anomalyDetector.detectAnomalies(event);
      insights.push(...anomalies);
    }

    // User segmentation
    if (this.userSegmentation && event.userId) {
      this.userSegmentation.processEvent(event);
      const segmentInsights = this.userSegmentation.generateInsights(event.userId);
      insights.push(...segmentInsights);
    }

    if (insights.length > 0) {
      this.handleInsights(insights);
    }
  }

  /**
   * Handle AI insights
   */
  private handleInsights(insights: AIInsight[]): void {
    for (const insight of insights) {
      // Track insights as events
      this.trackEvent('ai_insight', {
        insight_type: insight.type,
        confidence: insight.confidence,
        data: insight.data,
        recommendation: insight.recommendation
      });

      // Log to console in development
      if (process.env.NODE_ENV === 'development') {
        console.log('AI Insight:', insight);
      }
    }
  }

  /**
   * Analyze crash with AI
   */
  private async analyzeCrash(exception: string, stackTrace: string): Promise<string> {
    // Simple pattern-based analysis
    const patterns = [
      { pattern: /NullPointerException|null is not an object/, analysis: 'Null reference error - check object initialization' },
      { pattern: /OutOfMemoryError|memory/, analysis: 'Memory issue - possible memory leak or large allocation' },
      { pattern: /NetworkError|network/, analysis: 'Network connectivity issue' },
      { pattern: /TimeoutError|timeout/, analysis: 'Operation timeout - consider increasing timeout or optimizing' },
      { pattern: /PermissionDenied|permission/, analysis: 'Permission issue - check app permissions' }
    ];

    const combined = exception + ' ' + stackTrace;
    for (const { pattern, analysis } of patterns) {
      if (pattern.test(combined)) {
        return analysis;
      }
    }

    return 'Unknown error - requires manual investigation';
  }

  /**
   * Flush events to server
   */
  public async flush(): Promise<void> {
    const events = await this.eventQueue.flush();

    if (events.length === 0) {
      return;
    }

    try {
      // Encrypt events if privacy mode enabled
      const payload = this.encryption
        ? this.encryption.encryptData(events)
        : events;

      // Send to server
      await this.sendToServer(payload);

      // Clear stored events on successful send
      if (this.config.enableOfflineMode !== false) {
        await this.storage.clearEvents();
      }
    } catch (error) {
      console.error('Failed to flush events:', error);
      // Re-queue events on failure
      events.forEach(event => this.eventQueue.enqueue(event));
    }
  }

  /**
   * Send data to server
   */
  private async sendToServer(payload: any): Promise<void> {
    const endpoint = this.config.endpoint || 'https://api.mobile-analytics.io/v1/events';

    // This would be implemented by the native platforms
    // For now, just a placeholder
    if (typeof (global as any).nativeSend === 'function') {
      await (global as any).nativeSend(endpoint, payload, this.config.apiKey);
    }
  }

  /**
   * Restore offline events
   */
  private async restoreOfflineEvents(): Promise<void> {
    const events = await this.storage.loadEvents();
    if (events && events.length > 0) {
      this.eventQueue.restoreEvents(events);
    }
  }

  /**
   * Get user segments
   */
  public getUserSegments(): Map<string, string[]> | null {
    return this.userSegmentation?.segmentUsers() || null;
  }

  /**
   * Get performance summary
   */
  public getPerformanceSummary(): Record<string, any> | null {
    return this.performanceAnalyzer?.getPerformanceSummary() || null;
  }

  /**
   * Shutdown SDK
   */
  public async shutdown(): Promise<void> {
    this.sessionManager.endSession();
    await this.flush();
    this.eventQueue.stopAutoFlush();
    this.isInitialized = false;
  }
}

// Export singleton instance
export default new MobileAnalytics();
