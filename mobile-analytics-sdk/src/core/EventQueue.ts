/**
 * Event Queue Manager with offline support and batching
 */

import { AnalyticsEvent } from './types';

export class EventQueue {
  private queue: AnalyticsEvent[] = [];
  private batchSize: number;
  private flushInterval: number;
  private flushTimer?: NodeJS.Timeout;
  private isProcessing: boolean = false;

  constructor(batchSize: number = 20, flushInterval: number = 10000) {
    this.batchSize = batchSize;
    this.flushInterval = flushInterval;
    this.startAutoFlush();
  }

  /**
   * Add event to queue
   */
  public enqueue(event: AnalyticsEvent): void {
    this.queue.push(event);

    if (this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  /**
   * Get current queue size
   */
  public size(): number {
    return this.queue.length;
  }

  /**
   * Flush events to processing
   */
  public async flush(): Promise<AnalyticsEvent[]> {
    if (this.isProcessing || this.queue.length === 0) {
      return [];
    }

    this.isProcessing = true;
    const eventsToProcess = this.queue.splice(0, this.batchSize);
    this.isProcessing = false;

    return eventsToProcess;
  }

  /**
   * Clear all events from queue
   */
  public clear(): void {
    this.queue = [];
  }

  /**
   * Start automatic flush timer
   */
  private startAutoFlush(): void {
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }

  /**
   * Stop automatic flush timer
   */
  public stopAutoFlush(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
  }

  /**
   * Get all events (for persistence)
   */
  public getAllEvents(): AnalyticsEvent[] {
    return [...this.queue];
  }

  /**
   * Restore events from persistence
   */
  public restoreEvents(events: AnalyticsEvent[]): void {
    this.queue = [...events];
  }
}
