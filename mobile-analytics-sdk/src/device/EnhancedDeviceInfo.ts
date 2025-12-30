/**
 * Enhanced Device Information Collector
 * Captures detailed device, network, and system information
 */

export interface EnhancedDeviceInfo {
  // Basic device info
  platform: 'ios' | 'android';
  osVersion: string;
  deviceModel: string;
  manufacturer: string;
  deviceId?: string;

  // Screen info
  screenResolution: string;
  screenDensity: number;
  screenSize: string;
  orientation: 'portrait' | 'landscape';

  // System info
  locale: string;
  timezone: string;
  language: string;
  region: string;

  // Network info
  networkType: 'wifi' | 'cellular' | 'ethernet' | 'none';
  carrierName?: string;
  connectionSpeed?: string;
  ipAddress?: string;

  // Memory & Storage
  totalMemory?: number;
  availableMemory?: number;
  usedMemory?: number;
  totalStorage?: number;
  availableStorage?: number;

  // Battery
  batteryLevel?: number;
  isCharging?: boolean;
  batteryState?: 'charging' | 'unplugged' | 'full';

  // CPU & Performance
  cpuArchitecture?: string;
  cpuCores?: number;

  // App context
  isDebugMode: boolean;
  isEmulator: boolean;
  isRooted?: boolean; // Android
  isJailbroken?: boolean; // iOS

  // Accessibility
  isDarkMode: boolean;
  isReducedMotion: boolean;
  fontScale?: number;

  // Additional metadata
  deviceFingerprint?: string;
  installId?: string;
  firstInstallTime?: number;
  lastUpdateTime?: number;
}

export class EnhancedDeviceInfoCollector {
  private cachedInfo?: EnhancedDeviceInfo;
  private cacheExpiry: number = 60000; // 1 minute
  private lastCollectionTime: number = 0;

  /**
   * Collect comprehensive device information
   */
  public async collect(): Promise<EnhancedDeviceInfo> {
    // Return cached info if still valid
    if (
      this.cachedInfo &&
      Date.now() - this.lastCollectionTime < this.cacheExpiry
    ) {
      return this.cachedInfo;
    }

    const info = await this.collectDeviceInfo();
    this.cachedInfo = info;
    this.lastCollectionTime = Date.now();

    return info;
  }

  /**
   * Collect all device information
   */
  private async collectDeviceInfo(): Promise<EnhancedDeviceInfo> {
    // Call native methods to get device info
    const nativeInfo = await this.getNativeDeviceInfo();

    return {
      // Basic info
      platform: nativeInfo.platform,
      osVersion: nativeInfo.osVersion,
      deviceModel: nativeInfo.deviceModel,
      manufacturer: nativeInfo.manufacturer,
      deviceId: nativeInfo.deviceId,

      // Screen
      screenResolution: nativeInfo.screenResolution,
      screenDensity: nativeInfo.screenDensity || 1,
      screenSize: this.calculateScreenSize(nativeInfo.screenResolution),
      orientation: this.getOrientation(),

      // System
      locale: nativeInfo.locale,
      timezone: nativeInfo.timezone,
      language: nativeInfo.language || nativeInfo.locale.split('_')[0],
      region: nativeInfo.region || nativeInfo.locale.split('_')[1],

      // Network
      networkType: nativeInfo.networkType,
      carrierName: nativeInfo.carrierName,
      connectionSpeed: nativeInfo.connectionSpeed,
      ipAddress: nativeInfo.ipAddress,

      // Memory & Storage
      totalMemory: nativeInfo.totalMemory,
      availableMemory: nativeInfo.availableMemory,
      usedMemory: nativeInfo.usedMemory,
      totalStorage: nativeInfo.totalStorage,
      availableStorage: nativeInfo.availableStorage,

      // Battery
      batteryLevel: nativeInfo.batteryLevel,
      isCharging: nativeInfo.isCharging,
      batteryState: nativeInfo.batteryState,

      // CPU
      cpuArchitecture: nativeInfo.cpuArchitecture,
      cpuCores: nativeInfo.cpuCores,

      // App context
      isDebugMode: nativeInfo.isDebugMode || false,
      isEmulator: nativeInfo.isEmulator || false,
      isRooted: nativeInfo.isRooted,
      isJailbroken: nativeInfo.isJailbroken,

      // Accessibility
      isDarkMode: nativeInfo.isDarkMode || false,
      isReducedMotion: nativeInfo.isReducedMotion || false,
      fontScale: nativeInfo.fontScale,

      // Metadata
      deviceFingerprint: await this.generateFingerprint(nativeInfo),
      installId: nativeInfo.installId,
      firstInstallTime: nativeInfo.firstInstallTime,
      lastUpdateTime: nativeInfo.lastUpdateTime
    };
  }

  /**
   * Get device info from native platform
   */
  private async getNativeDeviceInfo(): Promise<any> {
    if (typeof (global as any).nativeDeviceInfo !== 'undefined') {
      return await (global as any).nativeDeviceInfo.getAll();
    }

    // Fallback to basic info
    return {
      platform: 'ios',
      osVersion: 'unknown',
      deviceModel: 'unknown',
      manufacturer: 'unknown',
      screenResolution: '0x0',
      locale: 'en_US',
      timezone: 'UTC',
      networkType: 'none'
    };
  }

  /**
   * Calculate screen size category
   */
  private calculateScreenSize(resolution: string): string {
    const [width, height] = resolution.split('x').map(Number);
    const diagonal = Math.sqrt(width * width + height * height);

    if (diagonal < 1000) return 'small';
    if (diagonal < 1500) return 'medium';
    if (diagonal < 2000) return 'large';
    return 'xlarge';
  }

  /**
   * Get screen orientation
   */
  private getOrientation(): 'portrait' | 'landscape' {
    if (typeof (global as any).nativeDeviceInfo !== 'undefined') {
      return (global as any).nativeDeviceInfo.getOrientation();
    }
    return 'portrait';
  }

  /**
   * Generate unique device fingerprint
   */
  private async generateFingerprint(info: any): Promise<string> {
    const components = [
      info.deviceModel,
      info.manufacturer,
      info.osVersion,
      info.screenResolution,
      info.timezone,
      info.locale
    ];

    const fingerprintString = components.join('|');

    // Simple hash (in production, use crypto)
    let hash = 0;
    for (let i = 0; i < fingerprintString.length; i++) {
      const char = fingerprintString.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }

    return Math.abs(hash).toString(36);
  }

  /**
   * Force refresh device info
   */
  public async refresh(): Promise<EnhancedDeviceInfo> {
    this.lastCollectionTime = 0;
    return await this.collect();
  }

  /**
   * Get specific device capability
   */
  public async hasCapability(capability: string): Promise<boolean> {
    if (typeof (global as any).nativeDeviceInfo !== 'undefined') {
      return await (global as any).nativeDeviceInfo.hasCapability(capability);
    }
    return false;
  }

  /**
   * Check if device is low-end
   */
  public async isLowEndDevice(): Promise<boolean> {
    const info = await this.collect();

    // Consider device low-end if:
    // - Less than 2GB RAM
    // - Less than 4 CPU cores
    // - Old OS version

    const lowMemory = (info.totalMemory || 0) < 2048;
    const fewCores = (info.cpuCores || 0) < 4;

    return lowMemory || fewCores;
  }
}
