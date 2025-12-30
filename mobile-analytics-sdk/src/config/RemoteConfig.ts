/**
 * Remote Configuration Manager
 * Allows dynamic custom params without app rebuild
 */

export interface RemoteConfigValue {
  key: string;
  value: any;
  type: 'string' | 'number' | 'boolean' | 'json';
  lastUpdated: number;
}

export class RemoteConfig {
  private config: Map<string, RemoteConfigValue> = new Map();
  private endpoint?: string;
  private apiKey?: string;
  private fetchInterval: number = 300000; // 5 minutes
  private fetchTimer?: NodeJS.Timeout;
  private listeners: Map<string, Array<(value: any) => void>> = new Map();

  constructor(endpoint?: string, apiKey?: string) {
    this.endpoint = endpoint;
    this.apiKey = apiKey;
  }

  /**
   * Initialize and fetch remote config
   */
  public async initialize(): Promise<void> {
    await this.fetchConfig();
    this.startAutoRefresh();
  }

  /**
   * Fetch configuration from remote server
   */
  public async fetchConfig(): Promise<void> {
    if (!this.endpoint) {
      return;
    }

    try {
      const response = await fetch(this.endpoint, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.updateConfig(data);
      }
    } catch (error) {
      console.error('Failed to fetch remote config:', error);
    }
  }

  /**
   * Update configuration values
   */
  private updateConfig(data: Record<string, any>): void {
    for (const [key, value] of Object.entries(data)) {
      const configValue: RemoteConfigValue = {
        key,
        value: value.value,
        type: value.type || this.inferType(value.value),
        lastUpdated: Date.now()
      };

      const oldValue = this.config.get(key);
      this.config.set(key, configValue);

      // Notify listeners if value changed
      if (!oldValue || oldValue.value !== configValue.value) {
        this.notifyListeners(key, configValue.value);
      }
    }
  }

  /**
   * Get configuration value
   */
  public get<T = any>(key: string, defaultValue?: T): T {
    const configValue = this.config.get(key);
    if (!configValue) {
      return defaultValue as T;
    }

    return configValue.value as T;
  }

  /**
   * Get string value
   */
  public getString(key: string, defaultValue: string = ''): string {
    return String(this.get(key, defaultValue));
  }

  /**
   * Get number value
   */
  public getNumber(key: string, defaultValue: number = 0): number {
    return Number(this.get(key, defaultValue));
  }

  /**
   * Get boolean value
   */
  public getBoolean(key: string, defaultValue: boolean = false): boolean {
    return Boolean(this.get(key, defaultValue));
  }

  /**
   * Get JSON value
   */
  public getJSON<T = any>(key: string, defaultValue?: T): T {
    const value = this.get(key);
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch {
        return defaultValue as T;
      }
    }
    return value || defaultValue as T;
  }

  /**
   * Set local configuration value (for testing)
   */
  public set(key: string, value: any): void {
    const configValue: RemoteConfigValue = {
      key,
      value,
      type: this.inferType(value),
      lastUpdated: Date.now()
    };

    this.config.set(key, configValue);
    this.notifyListeners(key, value);
  }

  /**
   * Get all configuration keys
   */
  public getKeys(): string[] {
    return Array.from(this.config.keys());
  }

  /**
   * Get all configuration values
   */
  public getAll(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [key, configValue] of this.config) {
      result[key] = configValue.value;
    }
    return result;
  }

  /**
   * Listen for configuration changes
   */
  public onChange(key: string, callback: (value: any) => void): () => void {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, []);
    }

    this.listeners.get(key)!.push(callback);

    // Return unsubscribe function
    return () => {
      const listeners = this.listeners.get(key);
      if (listeners) {
        const index = listeners.indexOf(callback);
        if (index > -1) {
          listeners.splice(index, 1);
        }
      }
    };
  }

  /**
   * Notify listeners of value change
   */
  private notifyListeners(key: string, value: any): void {
    const listeners = this.listeners.get(key);
    if (listeners) {
      listeners.forEach(callback => callback(value));
    }
  }

  /**
   * Infer type from value
   */
  private inferType(value: any): RemoteConfigValue['type'] {
    if (typeof value === 'string') return 'string';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    return 'json';
  }

  /**
   * Start automatic refresh
   */
  private startAutoRefresh(): void {
    this.fetchTimer = setInterval(() => {
      this.fetchConfig();
    }, this.fetchInterval);
  }

  /**
   * Stop automatic refresh
   */
  public stopAutoRefresh(): void {
    if (this.fetchTimer) {
      clearInterval(this.fetchTimer);
    }
  }

  /**
   * Set fetch interval
   */
  public setFetchInterval(interval: number): void {
    this.fetchInterval = interval;
    this.stopAutoRefresh();
    this.startAutoRefresh();
  }

  /**
   * Clear all configuration
   */
  public clear(): void {
    this.config.clear();
    this.listeners.clear();
  }
}
