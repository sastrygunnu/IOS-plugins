/**
 * Storage Manager for offline support
 */

import { AnalyticsEvent, CrashReport } from '../core/types';

export class StorageManager {
  private readonly EVENTS_KEY = 'mobile_analytics_events';
  private readonly CRASHES_KEY = 'mobile_analytics_crashes';

  /**
   * Save events to storage
   */
  public async saveEvents(events: AnalyticsEvent[]): Promise<void> {
    try {
      const data = JSON.stringify(events);
      await this.setItem(this.EVENTS_KEY, data);
    } catch (error) {
      console.error('Failed to save events:', error);
    }
  }

  /**
   * Load events from storage
   */
  public async loadEvents(): Promise<AnalyticsEvent[]> {
    try {
      const data = await this.getItem(this.EVENTS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load events:', error);
      return [];
    }
  }

  /**
   * Clear events from storage
   */
  public async clearEvents(): Promise<void> {
    try {
      await this.removeItem(this.EVENTS_KEY);
    } catch (error) {
      console.error('Failed to clear events:', error);
    }
  }

  /**
   * Save crash report
   */
  public async saveCrashReport(crash: CrashReport): Promise<void> {
    try {
      const existing = await this.loadCrashReports();
      existing.push(crash);
      await this.setItem(this.CRASHES_KEY, JSON.stringify(existing));
    } catch (error) {
      console.error('Failed to save crash report:', error);
    }
  }

  /**
   * Load crash reports
   */
  public async loadCrashReports(): Promise<CrashReport[]> {
    try {
      const data = await this.getItem(this.CRASHES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load crash reports:', error);
      return [];
    }
  }

  /**
   * Platform-specific storage implementation
   */
  private async setItem(key: string, value: string): Promise<void> {
    if (typeof (global as any).nativeStorage !== 'undefined') {
      await (global as any).nativeStorage.setItem(key, value);
    } else if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  }

  private async getItem(key: string): Promise<string | null> {
    if (typeof (global as any).nativeStorage !== 'undefined') {
      return await (global as any).nativeStorage.getItem(key);
    } else if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
    return null;
  }

  private async removeItem(key: string): Promise<void> {
    if (typeof (global as any).nativeStorage !== 'undefined') {
      await (global as any).nativeStorage.removeItem(key);
    } else if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  }
}
