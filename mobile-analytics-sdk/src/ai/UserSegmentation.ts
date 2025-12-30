/**
 * AI-powered User Segmentation
 * Automatically segments users based on behavior patterns
 */

import { AnalyticsEvent, UserProfile, AIInsight, InsightType } from '../core/types';

interface UserBehaviorPattern {
  userId: string;
  eventFrequency: Map<string, number>;
  sessionCount: number;
  avgSessionDuration: number;
  totalEvents: number;
  lastActive: number;
  favoriteFeatures: string[];
  engagementScore: number;
}

export class UserSegmentation {
  private userPatterns: Map<string, UserBehaviorPattern> = new Map();

  /**
   * Update user behavior pattern from event
   */
  public processEvent(event: AnalyticsEvent): void {
    const userId = event.userId || 'anonymous';

    let pattern = this.userPatterns.get(userId);
    if (!pattern) {
      pattern = this.createNewPattern(userId);
      this.userPatterns.set(userId, pattern);
    }

    this.updatePattern(pattern, event);
  }

  /**
   * Create new user behavior pattern
   */
  private createNewPattern(userId: string): UserBehaviorPattern {
    return {
      userId,
      eventFrequency: new Map(),
      sessionCount: 0,
      avgSessionDuration: 0,
      totalEvents: 0,
      lastActive: Date.now(),
      favoriteFeatures: [],
      engagementScore: 0
    };
  }

  /**
   * Update user pattern with new event
   */
  private updatePattern(pattern: UserBehaviorPattern, event: AnalyticsEvent): void {
    // Update event frequency
    const currentFreq = pattern.eventFrequency.get(event.eventName) || 0;
    pattern.eventFrequency.set(event.eventName, currentFreq + 1);

    // Update metrics
    pattern.totalEvents++;
    pattern.lastActive = event.timestamp;

    // Calculate engagement score (0-100)
    pattern.engagementScore = this.calculateEngagementScore(pattern);

    // Identify favorite features
    pattern.favoriteFeatures = this.identifyFavoriteFeatures(pattern);
  }

  /**
   * Calculate user engagement score
   */
  private calculateEngagementScore(pattern: UserBehaviorPattern): number {
    const daysSinceActive = (Date.now() - pattern.lastActive) / (1000 * 60 * 60 * 24);
    const recencyScore = Math.max(0, 100 - daysSinceActive * 10);

    const frequencyScore = Math.min(100, pattern.totalEvents / 10);

    const diversityScore = Math.min(100, pattern.eventFrequency.size * 5);

    return (recencyScore * 0.4 + frequencyScore * 0.4 + diversityScore * 0.2);
  }

  /**
   * Identify user's favorite features based on usage
   */
  private identifyFavoriteFeatures(pattern: UserBehaviorPattern): string[] {
    const sortedEvents = Array.from(pattern.eventFrequency.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([eventName]) => eventName);

    return sortedEvents;
  }

  /**
   * Segment users into categories
   */
  public segmentUsers(): Map<string, string[]> {
    const segments = new Map<string, string[]>();
    segments.set('power_users', []);
    segments.set('active_users', []);
    segments.set('casual_users', []);
    segments.set('at_risk', []);
    segments.set('dormant', []);

    for (const [userId, pattern] of this.userPatterns) {
      const segment = this.classifyUser(pattern);
      const users = segments.get(segment) || [];
      users.push(userId);
      segments.set(segment, users);
    }

    return segments;
  }

  /**
   * Classify user into a segment
   */
  private classifyUser(pattern: UserBehaviorPattern): string {
    const score = pattern.engagementScore;
    const daysSinceActive = (Date.now() - pattern.lastActive) / (1000 * 60 * 60 * 24);

    if (daysSinceActive > 30) {
      return 'dormant';
    }

    if (daysSinceActive > 7 && score < 40) {
      return 'at_risk';
    }

    if (score >= 75) {
      return 'power_users';
    }

    if (score >= 50) {
      return 'active_users';
    }

    return 'casual_users';
  }

  /**
   * Generate segmentation insights
   */
  public generateInsights(userId: string): AIInsight[] {
    const pattern = this.userPatterns.get(userId);
    if (!pattern) {
      return [];
    }

    const insights: AIInsight[] = [];
    const segment = this.classifyUser(pattern);

    insights.push({
      type: InsightType.SEGMENTATION,
      confidence: 0.85,
      timestamp: Date.now(),
      data: {
        userId,
        segment,
        engagementScore: pattern.engagementScore,
        totalEvents: pattern.totalEvents,
        favoriteFeatures: pattern.favoriteFeatures
      },
      recommendation: this.getSegmentRecommendation(segment, pattern)
    });

    // Check for churn risk
    if (segment === 'at_risk' || segment === 'dormant') {
      insights.push({
        type: InsightType.CHURN_RISK,
        confidence: segment === 'dormant' ? 0.9 : 0.7,
        timestamp: Date.now(),
        data: {
          userId,
          daysSinceActive: (Date.now() - pattern.lastActive) / (1000 * 60 * 60 * 24),
          previousEngagement: pattern.engagementScore
        },
        recommendation: 'Consider re-engagement campaign with personalized content or special offers.'
      });
    }

    return insights;
  }

  /**
   * Get recommendation based on segment
   */
  private getSegmentRecommendation(segment: string, pattern: UserBehaviorPattern): string {
    const recommendations: Record<string, string> = {
      power_users: 'Highly engaged user. Consider beta features, loyalty rewards, or referral programs.',
      active_users: 'Engaged user. Encourage exploration of new features and collect feedback.',
      casual_users: 'Moderate engagement. Send targeted notifications about features they haven\'t tried.',
      at_risk: 'User engagement declining. Send re-engagement campaign or personalized content.',
      dormant: 'User hasn\'t been active recently. Consider win-back campaign with special offers.'
    };

    return recommendations[segment] || 'Continue monitoring user behavior.';
  }

  /**
   * Predict user behavior
   */
  public predictNextAction(userId: string): AIInsight | null {
    const pattern = this.userPatterns.get(userId);
    if (!pattern || pattern.totalEvents < 10) {
      return null;
    }

    // Find most common event sequence patterns
    const mostLikelyEvent = pattern.favoriteFeatures[0];

    return {
      type: InsightType.PREDICTION,
      confidence: 0.65,
      timestamp: Date.now(),
      data: {
        userId,
        predictedEvent: mostLikelyEvent,
        basedOnPattern: pattern.favoriteFeatures
      },
      recommendation: `User is likely to perform "${mostLikelyEvent}" action next. Consider optimizing this flow.`
    };
  }
}
