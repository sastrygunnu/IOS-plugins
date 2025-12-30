/**
 * Session Management
 */

import { SessionInfo } from './types';
import { v4 as uuidv4 } from 'uuid';

export class SessionManager {
  private currentSession?: SessionInfo;
  private sessionTimeout: number = 30 * 60 * 1000; // 30 minutes
  private lastActivityTime: number = Date.now();
  private sessionEndCallback?: (session: SessionInfo) => void;

  constructor(sessionTimeout?: number) {
    if (sessionTimeout) {
      this.sessionTimeout = sessionTimeout;
    }
  }

  /**
   * Start a new session
   */
  public startSession(): SessionInfo {
    if (this.currentSession?.isActive) {
      this.endSession();
    }

    this.currentSession = {
      sessionId: uuidv4(),
      startTime: Date.now(),
      eventCount: 0,
      screenViews: [],
      isActive: true
    };

    this.lastActivityTime = Date.now();
    return this.currentSession;
  }

  /**
   * Get current active session or create new one
   */
  public getSession(): SessionInfo {
    if (!this.currentSession || !this.isSessionValid()) {
      return this.startSession();
    }

    return this.currentSession;
  }

  /**
   * Update session activity
   */
  public updateActivity(): void {
    this.lastActivityTime = Date.now();

    if (this.currentSession) {
      this.currentSession.eventCount++;
    }
  }

  /**
   * Add screen view to session
   */
  public addScreenView(screenName: string): void {
    if (this.currentSession) {
      this.currentSession.screenViews.push(screenName);
    }
  }

  /**
   * Check if current session is still valid
   */
  private isSessionValid(): boolean {
    const timeSinceLastActivity = Date.now() - this.lastActivityTime;
    return timeSinceLastActivity < this.sessionTimeout;
  }

  /**
   * End current session
   */
  public endSession(): void {
    if (!this.currentSession) {
      return;
    }

    this.currentSession.endTime = Date.now();
    this.currentSession.duration = this.currentSession.endTime - this.currentSession.startTime;
    this.currentSession.isActive = false;

    if (this.sessionEndCallback) {
      this.sessionEndCallback(this.currentSession);
    }
  }

  /**
   * Set callback for session end
   */
  public onSessionEnd(callback: (session: SessionInfo) => void): void {
    this.sessionEndCallback = callback;
  }

  /**
   * Get session duration in milliseconds
   */
  public getSessionDuration(): number {
    if (!this.currentSession) {
      return 0;
    }

    const endTime = this.currentSession.endTime || Date.now();
    return endTime - this.currentSession.startTime;
  }
}
