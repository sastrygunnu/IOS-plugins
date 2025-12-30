/**
 * AI-powered Performance Analysis
 * Detects and analyzes app performance issues
 */

import { PerformanceMetric, AIInsight, InsightType } from '../core/types';

interface PerformanceThresholds {
  appStartTime: number;
  screenLoadTime: number;
  apiResponseTime: number;
  frameRate: number;
  memoryUsage: number;
}

export class PerformanceAnalyzer {
  private metrics: Map<string, number[]> = new Map();
  private readonly maxHistorySize: number = 500;

  private thresholds: PerformanceThresholds = {
    appStartTime: 3000, // 3 seconds
    screenLoadTime: 1000, // 1 second
    apiResponseTime: 2000, // 2 seconds
    frameRate: 50, // FPS
    memoryUsage: 80 // percentage
  };

  /**
   * Track performance metric
   */
  public trackMetric(metric: PerformanceMetric): AIInsight[] {
    const insights: AIInsight[] = [];

    // Store metric
    this.storeMetric(metric.metricName, metric.value);

    // Analyze for issues
    const threshold = this.getThreshold(metric.metricName);
    if (threshold && this.isPerformanceIssue(metric, threshold)) {
      insights.push(this.createPerformanceInsight(metric, threshold));
    }

    // Detect trends
    const trendInsight = this.detectPerformanceTrend(metric.metricName);
    if (trendInsight) {
      insights.push(trendInsight);
    }

    return insights;
  }

  /**
   * Store metric in history
   */
  private storeMetric(metricName: string, value: number): void {
    if (!this.metrics.has(metricName)) {
      this.metrics.set(metricName, []);
    }

    const history = this.metrics.get(metricName)!;
    history.push(value);

    if (history.length > this.maxHistorySize) {
      history.shift();
    }
  }

  /**
   * Get threshold for metric
   */
  private getThreshold(metricName: string): number | null {
    const key = metricName.toLowerCase();

    if (key.includes('start')) return this.thresholds.appStartTime;
    if (key.includes('load')) return this.thresholds.screenLoadTime;
    if (key.includes('api') || key.includes('response')) return this.thresholds.apiResponseTime;
    if (key.includes('fps') || key.includes('frame')) return this.thresholds.frameRate;
    if (key.includes('memory')) return this.thresholds.memoryUsage;

    return null;
  }

  /**
   * Check if metric indicates performance issue
   */
  private isPerformanceIssue(metric: PerformanceMetric, threshold: number): boolean {
    const metricName = metric.metricName.toLowerCase();

    // For FPS, lower is worse
    if (metricName.includes('fps') || metricName.includes('frame')) {
      return metric.value < threshold;
    }

    // For other metrics, higher is worse
    return metric.value > threshold;
  }

  /**
   * Create performance issue insight
   */
  private createPerformanceInsight(metric: PerformanceMetric, threshold: number): AIInsight {
    const severity = this.calculateSeverity(metric.value, threshold, metric.metricName);

    return {
      type: InsightType.PERFORMANCE_ISSUE,
      confidence: 0.9,
      timestamp: Date.now(),
      data: {
        metricName: metric.metricName,
        value: metric.value,
        threshold,
        severity,
        context: metric.context
      },
      recommendation: this.getPerformanceRecommendation(metric.metricName, metric.value, threshold)
    };
  }

  /**
   * Calculate severity of performance issue
   */
  private calculateSeverity(value: number, threshold: number, metricName: string): string {
    const metricLower = metricName.toLowerCase();
    let ratio: number;

    if (metricLower.includes('fps') || metricLower.includes('frame')) {
      ratio = threshold / value;
    } else {
      ratio = value / threshold;
    }

    if (ratio >= 2) return 'critical';
    if (ratio >= 1.5) return 'high';
    if (ratio >= 1.2) return 'medium';
    return 'low';
  }

  /**
   * Get performance recommendation
   */
  private getPerformanceRecommendation(metricName: string, value: number, threshold: number): string {
    const metricLower = metricName.toLowerCase();

    if (metricLower.includes('start')) {
      return `App start time (${value}ms) exceeds threshold (${threshold}ms). Consider lazy loading, reducing initialization work, or optimizing startup code.`;
    }

    if (metricLower.includes('load')) {
      return `Screen load time (${value}ms) exceeds threshold (${threshold}ms). Consider code splitting, image optimization, or caching strategies.`;
    }

    if (metricLower.includes('api') || metricLower.includes('response')) {
      return `API response time (${value}ms) exceeds threshold (${threshold}ms). Consider implementing caching, optimizing queries, or using pagination.`;
    }

    if (metricLower.includes('fps') || metricLower.includes('frame')) {
      return `Frame rate (${value} FPS) is below threshold (${threshold} FPS). Consider reducing animations, optimizing renders, or simplifying UI.`;
    }

    if (metricLower.includes('memory')) {
      return `Memory usage (${value}%) exceeds threshold (${threshold}%). Check for memory leaks, reduce cache size, or optimize data structures.`;
    }

    return `Performance metric "${metricName}" needs attention. Value: ${value}, Threshold: ${threshold}.`;
  }

  /**
   * Detect performance trends
   */
  private detectPerformanceTrend(metricName: string): AIInsight | null {
    const history = this.metrics.get(metricName);
    if (!history || history.length < 20) {
      return null;
    }

    // Compare recent vs older metrics
    const recent = history.slice(-10);
    const older = history.slice(-20, -10);

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;

    const metricLower = metricName.toLowerCase();
    const isFPS = metricLower.includes('fps') || metricLower.includes('frame');

    const change = ((recentAvg - olderAvg) / olderAvg) * 100;
    const isDegrading = isFPS ? change < -15 : change > 15;

    if (isDegrading) {
      return {
        type: InsightType.PERFORMANCE_ISSUE,
        confidence: 0.75,
        timestamp: Date.now(),
        data: {
          metricName,
          trendType: 'degradation',
          changePercent: Math.abs(change),
          recentAverage: recentAvg,
          previousAverage: olderAvg
        },
        recommendation: `Performance for "${metricName}" is degrading (${Math.abs(change).toFixed(1)}% worse). Investigate recent changes or increasing data load.`
      };
    }

    return null;
  }

  /**
   * Get performance summary
   */
  public getPerformanceSummary(): Record<string, any> {
    const summary: Record<string, any> = {};

    for (const [metricName, values] of this.metrics) {
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);
      const p95 = this.calculatePercentile(values, 95);

      summary[metricName] = {
        average: avg,
        min,
        max,
        p95,
        samples: values.length
      };
    }

    return summary;
  }

  /**
   * Calculate percentile
   */
  private calculatePercentile(values: number[], percentile: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[index];
  }

  /**
   * Set custom thresholds
   */
  public setThresholds(thresholds: Partial<PerformanceThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }
}
