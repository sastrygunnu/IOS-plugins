/**
 * AI-powered Anomaly Detection
 * Uses statistical methods and pattern recognition to detect unusual behavior
 */

import { AnalyticsEvent, AIInsight, InsightType } from '../core/types';

interface MetricStats {
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  count: number;
}

export class AnomalyDetector {
  private eventHistory: Map<string, number[]> = new Map();
  private readonly historyWindow: number = 1000; // Keep last 1000 events per type
  private readonly zScoreThreshold: number = 3; // Standard deviations for anomaly

  /**
   * Analyze event for anomalies
   */
  public async detectAnomalies(event: AnalyticsEvent): Promise<AIInsight[]> {
    const insights: AIInsight[] = [];

    // Track event frequency
    this.trackEventOccurrence(event.eventName, event.timestamp);

    // Detect frequency anomalies
    const frequencyAnomaly = this.detectFrequencyAnomaly(event.eventName);
    if (frequencyAnomaly) {
      insights.push(frequencyAnomaly);
    }

    // Detect property value anomalies
    if (event.properties) {
      const propertyAnomalies = this.detectPropertyAnomalies(event);
      insights.push(...propertyAnomalies);
    }

    return insights;
  }

  /**
   * Track event occurrence timestamp
   */
  private trackEventOccurrence(eventName: string, timestamp: number): void {
    if (!this.eventHistory.has(eventName)) {
      this.eventHistory.set(eventName, []);
    }

    const history = this.eventHistory.get(eventName)!;
    history.push(timestamp);

    // Keep only recent history
    if (history.length > this.historyWindow) {
      history.shift();
    }
  }

  /**
   * Detect anomalies in event frequency
   */
  private detectFrequencyAnomaly(eventName: string): AIInsight | null {
    const history = this.eventHistory.get(eventName);
    if (!history || history.length < 10) {
      return null; // Need enough data
    }

    // Calculate time intervals between events
    const intervals: number[] = [];
    for (let i = 1; i < history.length; i++) {
      intervals.push(history[i] - history[i - 1]);
    }

    const stats = this.calculateStats(intervals);
    const latestInterval = intervals[intervals.length - 1];

    // Check if latest interval is anomalous
    const zScore = Math.abs((latestInterval - stats.mean) / stats.stdDev);

    if (zScore > this.zScoreThreshold) {
      const isSpike = latestInterval < stats.mean;
      return {
        type: InsightType.ANOMALY,
        confidence: Math.min(zScore / this.zScoreThreshold, 1.0),
        timestamp: Date.now(),
        data: {
          eventName,
          anomalyType: isSpike ? 'frequency_spike' : 'frequency_drop',
          expectedInterval: stats.mean,
          actualInterval: latestInterval,
          zScore
        },
        recommendation: isSpike
          ? `Event "${eventName}" is occurring more frequently than usual. This may indicate increased user engagement or a potential issue.`
          : `Event "${eventName}" is occurring less frequently than usual. This may indicate decreased user engagement.`
      };
    }

    return null;
  }

  /**
   * Detect anomalies in event property values
   */
  private detectPropertyAnomalies(event: AnalyticsEvent): AIInsight[] {
    const insights: AIInsight[] = [];

    if (!event.properties) {
      return insights;
    }

    for (const [key, value] of Object.entries(event.properties)) {
      if (typeof value === 'number') {
        const propertyKey = `${event.eventName}:${key}`;
        const anomaly = this.detectNumericPropertyAnomaly(propertyKey, value);

        if (anomaly) {
          insights.push(anomaly);
        }
      }
    }

    return insights;
  }

  /**
   * Detect anomalies in numeric property values
   */
  private detectNumericPropertyAnomaly(propertyKey: string, value: number): AIInsight | null {
    if (!this.eventHistory.has(propertyKey)) {
      this.eventHistory.set(propertyKey, []);
    }

    const history = this.eventHistory.get(propertyKey)!;
    history.push(value);

    if (history.length > this.historyWindow) {
      history.shift();
    }

    if (history.length < 10) {
      return null;
    }

    const stats = this.calculateStats(history);
    const zScore = Math.abs((value - stats.mean) / stats.stdDev);

    if (zScore > this.zScoreThreshold) {
      return {
        type: InsightType.ANOMALY,
        confidence: Math.min(zScore / this.zScoreThreshold, 1.0),
        timestamp: Date.now(),
        data: {
          propertyKey,
          expectedValue: stats.mean,
          actualValue: value,
          zScore,
          anomalyType: 'property_value_anomaly'
        },
        recommendation: `Property "${propertyKey}" has an unusual value (${value} vs expected ${stats.mean.toFixed(2)}).`
      };
    }

    return null;
  }

  /**
   * Calculate statistical measures
   */
  private calculateStats(values: number[]): MetricStats {
    const count = values.length;
    const sum = values.reduce((a, b) => a + b, 0);
    const mean = sum / count;

    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / count;
    const stdDev = Math.sqrt(variance);

    return {
      mean,
      stdDev,
      min: Math.min(...values),
      max: Math.max(...values),
      count
    };
  }

  /**
   * Clear history for specific event
   */
  public clearHistory(eventName?: string): void {
    if (eventName) {
      this.eventHistory.delete(eventName);
    } else {
      this.eventHistory.clear();
    }
  }
}
