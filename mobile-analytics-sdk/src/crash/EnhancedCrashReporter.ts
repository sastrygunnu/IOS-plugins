/**
 * Enhanced Crash Reporter with detailed context
 */

import { EnhancedDeviceInfo } from '../device/EnhancedDeviceInfo';
import { LocationData } from '../location/LocationTracker';

export interface EnhancedCrashReport {
  // Crash identification
  crashId: string;
  timestamp: number;

  // Exception details
  exception: string;
  message: string;
  stackTrace: string;
  exceptionType: 'fatal' | 'handled' | 'anr';

  // Thread information
  threadName?: string;
  threadId?: string;
  isMainThread: boolean;

  // Device context
  deviceInfo: EnhancedDeviceInfo;

  // App context
  appVersion: string;
  appBuild: string;
  appState: 'foreground' | 'background';
  sessionId: string;
  userId?: string;

  // Screen context
  currentScreen?: string;
  previousScreen?: string;
  screenHistory?: string[];

  // Memory state
  availableMemoryAtCrash?: number;
  memoryWarningCount?: number;

  // User actions (breadcrumbs)
  breadcrumbs: Breadcrumb[];

  // Custom metadata
  customData?: Record<string, any>;
  tags?: string[];

  // Location context
  location?: LocationData;

  // AI Analysis
  aiAnalysis?: CrashAnalysis;
  similarCrashes?: string[];

  // Attachments
  logs?: string[];
  screenshots?: string[];
}

export interface Breadcrumb {
  timestamp: number;
  type: 'navigation' | 'user_action' | 'network' | 'state_change' | 'log';
  category: string;
  message: string;
  level: 'debug' | 'info' | 'warning' | 'error';
  data?: Record<string, any>;
}

export interface CrashAnalysis {
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  rootCause?: string;
  suggestedFix?: string;
  affectedUsers?: number;
  occurrenceCount?: number;
  firstSeen?: number;
  lastSeen?: number;
  patterns?: string[];
}

export class EnhancedCrashReporter {
  private breadcrumbs: Breadcrumb[] = [];
  private maxBreadcrumbs: number = 100;
  private customData: Record<string, any> = {};
  private tags: Set<string> = new Set();
  private screenHistory: string[] = [];
  private memoryWarningCount: number = 0;

  /**
   * Add breadcrumb for crash context
   */
  public addBreadcrumb(breadcrumb: Omit<Breadcrumb, 'timestamp'>): void {
    this.breadcrumbs.push({
      ...breadcrumb,
      timestamp: Date.now()
    });

    // Keep only recent breadcrumbs
    if (this.breadcrumbs.length > this.maxBreadcrumbs) {
      this.breadcrumbs.shift();
    }
  }

  /**
   * Log user action
   */
  public logUserAction(action: string, data?: Record<string, any>): void {
    this.addBreadcrumb({
      type: 'user_action',
      category: 'interaction',
      message: action,
      level: 'info',
      data
    });
  }

  /**
   * Log navigation
   */
  public logNavigation(from: string, to: string): void {
    this.screenHistory.push(to);
    if (this.screenHistory.length > 10) {
      this.screenHistory.shift();
    }

    this.addBreadcrumb({
      type: 'navigation',
      category: 'navigation',
      message: `Navigate from ${from} to ${to}`,
      level: 'info',
      data: { from, to }
    });
  }

  /**
   * Log network request
   */
  public logNetworkRequest(
    method: string,
    url: string,
    status?: number,
    duration?: number
  ): void {
    this.addBreadcrumb({
      type: 'network',
      category: 'http',
      message: `${method} ${url}`,
      level: status && status >= 400 ? 'error' : 'info',
      data: { method, url, status, duration }
    });
  }

  /**
   * Log state change
   */
  public logStateChange(state: string, data?: Record<string, any>): void {
    this.addBreadcrumb({
      type: 'state_change',
      category: 'state',
      message: `State changed: ${state}`,
      level: 'info',
      data
    });
  }

  /**
   * Add custom data to crash reports
   */
  public setCustomData(key: string, value: any): void {
    this.customData[key] = value;
  }

  /**
   * Add tag to crash reports
   */
  public addTag(tag: string): void {
    this.tags.add(tag);
  }

  /**
   * Record memory warning
   */
  public recordMemoryWarning(): void {
    this.memoryWarningCount++;
    this.addBreadcrumb({
      type: 'log',
      category: 'memory',
      message: 'Memory warning received',
      level: 'warning',
      data: { count: this.memoryWarningCount }
    });
  }

  /**
   * Create enhanced crash report
   */
  public async createCrashReport(
    exception: Error,
    context: {
      deviceInfo: EnhancedDeviceInfo;
      appVersion: string;
      appBuild: string;
      appState: 'foreground' | 'background';
      sessionId: string;
      userId?: string;
      currentScreen?: string;
      location?: LocationData;
    }
  ): Promise<EnhancedCrashReport> {
    const crashId = this.generateCrashId();
    const stackTrace = exception.stack || '';

    // Analyze crash
    const aiAnalysis = await this.analyzeCrash(
      exception.name,
      exception.message,
      stackTrace
    );

    const report: EnhancedCrashReport = {
      crashId,
      timestamp: Date.now(),

      // Exception details
      exception: exception.name,
      message: exception.message,
      stackTrace,
      exceptionType: 'fatal',

      // Thread info
      isMainThread: true,

      // Device context
      deviceInfo: context.deviceInfo,

      // App context
      appVersion: context.appVersion,
      appBuild: context.appBuild,
      appState: context.appState,
      sessionId: context.sessionId,
      userId: context.userId,

      // Screen context
      currentScreen: context.currentScreen,
      previousScreen: this.getPreviousScreen(),
      screenHistory: [...this.screenHistory],

      // Memory state
      availableMemoryAtCrash: context.deviceInfo.availableMemory,
      memoryWarningCount: this.memoryWarningCount,

      // User actions
      breadcrumbs: [...this.breadcrumbs],

      // Custom metadata
      customData: { ...this.customData },
      tags: Array.from(this.tags),

      // Location
      location: context.location,

      // AI Analysis
      aiAnalysis,

      // Logs
      logs: this.getRecentLogs()
    };

    return report;
  }

  /**
   * Analyze crash with AI
   */
  private async analyzeCrash(
    exception: string,
    message: string,
    stackTrace: string
  ): Promise<CrashAnalysis> {
    // Pattern-based analysis
    const patterns = this.identifyPatterns(exception, message, stackTrace);
    const category = this.categorizeCrash(exception, message);
    const rootCause = this.identifyRootCause(exception, message, stackTrace);
    const severity = this.determineSeverity(exception, patterns);

    return {
      category,
      severity,
      rootCause,
      suggestedFix: this.getSuggestedFix(category, rootCause),
      patterns
    };
  }

  /**
   * Identify crash patterns
   */
  private identifyPatterns(
    exception: string,
    message: string,
    stackTrace: string
  ): string[] {
    const patterns: string[] = [];
    const combined = `${exception} ${message} ${stackTrace}`.toLowerCase();

    const patternMap: Record<string, RegExp> = {
      null_pointer: /null|undefined|nil/,
      memory_leak: /memory|oom|out of memory/,
      network_error: /network|connection|timeout|socket/,
      json_parse: /json|parse|syntax/,
      permission: /permission|denied|unauthorized/,
      state_corruption: /state|invalid|inconsistent/,
      concurrency: /thread|race|deadlock|concurrent/,
      array_bounds: /index|bounds|range/,
      type_error: /type|cast|conversion/
    };

    for (const [pattern, regex] of Object.entries(patternMap)) {
      if (regex.test(combined)) {
        patterns.push(pattern);
      }
    }

    return patterns;
  }

  /**
   * Categorize crash
   */
  private categorizeCrash(exception: string, message: string): string {
    const combined = `${exception} ${message}`.toLowerCase();

    if (/null|undefined/.test(combined)) return 'Null Reference';
    if (/memory/.test(combined)) return 'Memory Issue';
    if (/network/.test(combined)) return 'Network Error';
    if (/timeout/.test(combined)) return 'Timeout';
    if (/permission/.test(combined)) return 'Permission Denied';
    if (/json/.test(combined)) return 'Data Parsing';

    return 'Unknown';
  }

  /**
   * Identify root cause
   */
  private identifyRootCause(
    exception: string,
    message: string,
    stackTrace: string
  ): string {
    const patterns = this.identifyPatterns(exception, message, stackTrace);

    if (patterns.includes('null_pointer')) {
      return 'Attempted to access property on null/undefined object';
    }
    if (patterns.includes('memory_leak')) {
      return 'Insufficient memory or memory leak';
    }
    if (patterns.includes('network_error')) {
      return 'Network connectivity or API issue';
    }
    if (patterns.includes('json_parse')) {
      return 'Invalid JSON data from server or storage';
    }

    return 'Root cause analysis requires manual investigation';
  }

  /**
   * Determine crash severity
   */
  private determineSeverity(exception: string, patterns: string[]): CrashAnalysis['severity'] {
    if (patterns.includes('memory_leak') || patterns.includes('state_corruption')) {
      return 'critical';
    }
    if (patterns.includes('null_pointer') || patterns.includes('concurrency')) {
      return 'high';
    }
    if (patterns.includes('network_error') || patterns.includes('timeout')) {
      return 'medium';
    }
    return 'low';
  }

  /**
   * Get suggested fix
   */
  private getSuggestedFix(category: string, rootCause: string): string {
    const fixes: Record<string, string> = {
      'Null Reference': 'Add null/undefined checks before accessing properties. Use optional chaining (?.) where appropriate.',
      'Memory Issue': 'Check for memory leaks. Profile memory usage. Optimize large data structures.',
      'Network Error': 'Implement proper error handling and retry logic. Check network connectivity before requests.',
      'Timeout': 'Increase timeout duration or optimize slow operations. Implement cancellation.',
      'Permission Denied': 'Request required permissions before accessing restricted features.',
      'Data Parsing': 'Validate JSON structure before parsing. Add try-catch around parsing code.'
    };

    return fixes[category] || 'Review stack trace and recent code changes.';
  }

  /**
   * Get previous screen
   */
  private getPreviousScreen(): string | undefined {
    return this.screenHistory.length >= 2
      ? this.screenHistory[this.screenHistory.length - 2]
      : undefined;
  }

  /**
   * Get recent logs
   */
  private getRecentLogs(): string[] {
    return this.breadcrumbs
      .filter(b => b.type === 'log')
      .slice(-50)
      .map(b => `[${new Date(b.timestamp).toISOString()}] ${b.level}: ${b.message}`);
  }

  /**
   * Generate unique crash ID
   */
  private generateCrashId(): string {
    return `crash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clear breadcrumbs
   */
  public clearBreadcrumbs(): void {
    this.breadcrumbs = [];
  }

  /**
   * Reset crash reporter state
   */
  public reset(): void {
    this.breadcrumbs = [];
    this.customData = {};
    this.tags.clear();
    this.screenHistory = [];
    this.memoryWarningCount = 0;
  }
}
