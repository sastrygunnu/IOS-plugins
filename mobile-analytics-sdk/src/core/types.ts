/**
 * Core type definitions for Mobile Analytics SDK
 */

export interface AnalyticsConfig {
  apiKey: string;
  endpoint?: string;
  enableAI?: boolean;
  enableOfflineMode?: boolean;
  batchSize?: number;
  flushInterval?: number;
  privacyMode?: PrivacyMode;
  enableCrashReporting?: boolean;
  enablePerformanceMonitoring?: boolean;
  customUserId?: string;

  // PII Configuration (all default to false for privacy)
  collectPII?: boolean;          // Master switch - enables all PII collection
  collectEmail?: boolean;        // Collect email addresses
  collectPhone?: boolean;        // Collect phone numbers
  collectName?: boolean;         // Collect user names
  collectAddress?: boolean;      // Collect physical addresses
  collectIPAddress?: boolean;    // Collect IP addresses
  collectDeviceId?: boolean;     // Use real device ID (vs anonymous)
  customPIIFields?: string[];    // Additional fields to treat as PII
}

export enum PrivacyMode {
  FULL = 'full',
  ANONYMIZED = 'anonymized',
  MINIMAL = 'minimal'
}

export interface AnalyticsEvent {
  eventId: string;
  eventName: string;
  timestamp: number;
  userId?: string;
  sessionId: string;
  properties?: Record<string, any>;
  userProperties?: Record<string, any>;
  deviceInfo?: DeviceInfo;
  appInfo?: AppInfo;
}

export interface DeviceInfo {
  platform: 'ios' | 'android';
  osVersion: string;
  deviceModel: string;
  manufacturer?: string;
  screenResolution?: string;
  locale: string;
  timezone: string;
  networkType?: string;
  batteryLevel?: number;
  availableMemory?: number;
}

export interface AppInfo {
  appVersion: string;
  appBuild: string;
  appId: string;
}

export interface UserProfile {
  userId: string;
  createdAt: number;
  lastSeen: number;
  sessionCount: number;
  totalEvents: number;
  customProperties: Record<string, any>;
  segments: string[];
}

export interface SessionInfo {
  sessionId: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  eventCount: number;
  screenViews: string[];
  isActive: boolean;
}

export interface AIInsight {
  type: InsightType;
  confidence: number;
  timestamp: number;
  data: any;
  recommendation?: string;
}

export enum InsightType {
  ANOMALY = 'anomaly',
  PREDICTION = 'prediction',
  SEGMENTATION = 'segmentation',
  CHURN_RISK = 'churn_risk',
  ENGAGEMENT_PATTERN = 'engagement_pattern',
  PERFORMANCE_ISSUE = 'performance_issue'
}

export interface PerformanceMetric {
  metricName: string;
  value: number;
  timestamp: number;
  context?: Record<string, any>;
}

export interface CrashReport {
  crashId: string;
  timestamp: number;
  exception: string;
  stackTrace: string;
  deviceInfo: DeviceInfo;
  appInfo: AppInfo;
  aiAnalysis?: string;
}
