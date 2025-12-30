/**
 * Location Tracking with reverse geocoding for city/state
 */

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  timestamp: number;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

export class LocationTracker {
  private lastKnownLocation?: LocationData;
  private watchId?: number;
  private isTracking: boolean = false;

  /**
   * Get current location
   */
  public async getCurrentLocation(): Promise<LocationData | null> {
    try {
      const position = await this.getPosition();
      const locationData = await this.enrichLocationData(position);
      this.lastKnownLocation = locationData;
      return locationData;
    } catch (error) {
      console.error('Failed to get location:', error);
      return null;
    }
  }

  /**
   * Start continuous location tracking
   */
  public startTracking(callback: (location: LocationData) => void): void {
    if (this.isTracking) {
      return;
    }

    // Use native location tracking
    if (typeof (global as any).nativeLocation !== 'undefined') {
      (global as any).nativeLocation.startTracking((position: any) => {
        this.enrichLocationData(position).then((locationData) => {
          this.lastKnownLocation = locationData;
          callback(locationData);
        });
      });
      this.isTracking = true;
    }
  }

  /**
   * Stop location tracking
   */
  public stopTracking(): void {
    if (typeof (global as any).nativeLocation !== 'undefined') {
      (global as any).nativeLocation.stopTracking();
    }
    this.isTracking = false;
  }

  /**
   * Get last known location
   */
  public getLastKnownLocation(): LocationData | null {
    return this.lastKnownLocation || null;
  }

  /**
   * Get position from native platform
   */
  private async getPosition(): Promise<any> {
    return new Promise((resolve, reject) => {
      if (typeof (global as any).nativeLocation !== 'undefined') {
        (global as any).nativeLocation.getCurrentPosition(
          (position: any) => resolve(position),
          (error: any) => reject(error)
        );
      } else {
        reject(new Error('Location services not available'));
      }
    });
  }

  /**
   * Enrich location data with reverse geocoding
   */
  private async enrichLocationData(position: any): Promise<LocationData> {
    const baseData: LocationData = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude,
      timestamp: position.timestamp || Date.now()
    };

    // Reverse geocode to get city/state
    const geocodedData = await this.reverseGeocode(
      baseData.latitude,
      baseData.longitude
    );

    return {
      ...baseData,
      ...geocodedData
    };
  }

  /**
   * Reverse geocode coordinates to city/state/country
   */
  private async reverseGeocode(
    latitude: number,
    longitude: number
  ): Promise<Partial<LocationData>> {
    try {
      // Use native geocoding if available
      if (typeof (global as any).nativeGeocoder !== 'undefined') {
        const result = await (global as any).nativeGeocoder.reverseGeocode(
          latitude,
          longitude
        );

        return {
          city: result.city || result.locality,
          state: result.state || result.administrativeArea,
          country: result.country || result.countryCode,
          postalCode: result.postalCode
        };
      }

      // Fallback to online geocoding service
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
      );

      if (response.ok) {
        const data = await response.json();
        return {
          city: data.address?.city || data.address?.town || data.address?.village,
          state: data.address?.state,
          country: data.address?.country,
          postalCode: data.address?.postcode
        };
      }
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
    }

    return {};
  }

  /**
   * Check if location services are available
   */
  public async isLocationAvailable(): Promise<boolean> {
    if (typeof (global as any).nativeLocation !== 'undefined') {
      return await (global as any).nativeLocation.isAvailable();
    }
    return false;
  }

  /**
   * Request location permissions
   */
  public async requestPermissions(): Promise<boolean> {
    if (typeof (global as any).nativeLocation !== 'undefined') {
      return await (global as any).nativeLocation.requestPermissions();
    }
    return false;
  }
}
