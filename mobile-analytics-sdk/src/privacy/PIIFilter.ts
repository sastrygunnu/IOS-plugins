/**
 * PII (Personally Identifiable Information) Filter
 * Automatically removes/masks PII data unless explicitly enabled
 */

export interface PIIConfig {
  collectPII: boolean;          // Default: false
  collectEmail: boolean;        // Default: false
  collectPhone: boolean;        // Default: false
  collectName: boolean;         // Default: false
  collectAddress: boolean;      // Default: false
  collectIPAddress: boolean;    // Default: false
  collectDeviceId: boolean;     // Default: false (uses anonymous ID instead)
  customPIIFields?: string[];   // Custom fields to treat as PII
}

export class PIIFilter {
  private config: PIIConfig;

  // Common PII patterns
  private readonly EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  private readonly PHONE_PATTERN = /(\+?\d{1,3}[-.]?)?\(?\d{3}\)?[-.]?\d{3}[-.]?\d{4}/g;
  private readonly SSN_PATTERN = /\d{3}-\d{2}-\d{4}/g;
  private readonly CREDIT_CARD_PATTERN = /\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}/g;
  private readonly IP_PATTERN = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;

  // PII field names (common variations)
  private readonly PII_FIELDS = new Set([
    'email', 'e-mail', 'email_address', 'user_email',
    'phone', 'phone_number', 'mobile', 'telephone', 'cell',
    'name', 'first_name', 'last_name', 'full_name', 'username',
    'address', 'street', 'city', 'zip', 'postal_code', 'zipcode',
    'ssn', 'social_security', 'social_security_number',
    'dob', 'date_of_birth', 'birth_date', 'birthday',
    'credit_card', 'card_number', 'cc_number',
    'passport', 'passport_number', 'license', 'drivers_license',
    'ip', 'ip_address', 'ipaddress',
    'device_id', 'udid', 'imei', 'mac_address'
  ]);

  constructor(config: Partial<PIIConfig> = {}) {
    // Default: DO NOT collect PII
    this.config = {
      collectPII: false,
      collectEmail: false,
      collectPhone: false,
      collectName: false,
      collectAddress: false,
      collectIPAddress: false,
      collectDeviceId: false,
      ...config
    };

    // Add custom PII fields
    if (config.customPIIFields) {
      config.customPIIFields.forEach(field =>
        this.PII_FIELDS.add(field.toLowerCase())
      );
    }
  }

  /**
   * Filter PII from event properties
   */
  public filterEventProperties(properties: Record<string, any>): Record<string, any> {
    if (this.config.collectPII) {
      return properties; // PII collection enabled, return as-is
    }

    const filtered: Record<string, any> = {};

    for (const [key, value] of Object.entries(properties)) {
      const lowerKey = key.toLowerCase();

      // Check if this is a known PII field
      if (this.isPIIField(lowerKey)) {
        // Specific PII type handling
        if (lowerKey.includes('email') && !this.config.collectEmail) {
          filtered[key] = this.maskEmail(String(value));
        } else if (lowerKey.includes('phone') && !this.config.collectPhone) {
          filtered[key] = this.maskPhone(String(value));
        } else if (this.isNameField(lowerKey) && !this.config.collectName) {
          filtered[key] = this.maskName(String(value));
        } else if (this.isAddressField(lowerKey) && !this.config.collectAddress) {
          filtered[key] = '[REDACTED]';
        } else if (lowerKey.includes('ip') && !this.config.collectIPAddress) {
          filtered[key] = this.maskIP(String(value));
        } else {
          filtered[key] = '[PII_REMOVED]';
        }
      } else if (typeof value === 'string') {
        // Scan string values for PII patterns
        filtered[key] = this.maskPIIInString(value);
      } else if (typeof value === 'object' && value !== null) {
        // Recursively filter nested objects
        filtered[key] = this.filterEventProperties(value);
      } else {
        filtered[key] = value;
      }
    }

    return filtered;
  }

  /**
   * Check if field name is PII
   */
  private isPIIField(fieldName: string): boolean {
    return this.PII_FIELDS.has(fieldName);
  }

  /**
   * Check if field is a name field
   */
  private isNameField(fieldName: string): boolean {
    return fieldName.includes('name') &&
           !fieldName.includes('screen') &&
           !fieldName.includes('event') &&
           !fieldName.includes('app');
  }

  /**
   * Check if field is an address field
   */
  private isAddressField(fieldName: string): boolean {
    return fieldName.includes('address') ||
           fieldName.includes('street') ||
           fieldName.includes('zip');
  }

  /**
   * Mask email address
   */
  private maskEmail(email: string): string {
    if (!email || !email.includes('@')) return email;

    const [local, domain] = email.split('@');
    const maskedLocal = local.length > 2
      ? local[0] + '*'.repeat(local.length - 2) + local[local.length - 1]
      : local[0] + '*';

    return `${maskedLocal}@${domain}`;
  }

  /**
   * Mask phone number
   */
  private maskPhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 4) return '***';

    return '*'.repeat(digits.length - 4) + digits.slice(-4);
  }

  /**
   * Mask name
   */
  private maskName(name: string): string {
    if (!name) return name;

    const parts = name.split(' ');
    return parts.map(part =>
      part.length > 0 ? part[0] + '*'.repeat(Math.max(part.length - 1, 0)) : part
    ).join(' ');
  }

  /**
   * Mask IP address
   */
  private maskIP(ip: string): string {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.xxx.xxx`;
    }
    return 'xxx.xxx.xxx.xxx';
  }

  /**
   * Mask PII patterns in string
   */
  private maskPIIInString(text: string): string {
    let masked = text;

    // Mask emails
    if (!this.config.collectEmail) {
      masked = masked.replace(this.EMAIL_PATTERN, (email) => this.maskEmail(email));
    }

    // Mask phone numbers
    if (!this.config.collectPhone) {
      masked = masked.replace(this.PHONE_PATTERN, (phone) => this.maskPhone(phone));
    }

    // Mask SSN
    masked = masked.replace(this.SSN_PATTERN, '***-**-****');

    // Mask credit cards
    masked = masked.replace(this.CREDIT_CARD_PATTERN, '**** **** **** ****');

    // Mask IP addresses
    if (!this.config.collectIPAddress) {
      masked = masked.replace(this.IP_PATTERN, (ip) => this.maskIP(ip));
    }

    return masked;
  }

  /**
   * Generate anonymous device ID
   */
  public getAnonymousDeviceId(realDeviceId: string): string {
    if (this.config.collectDeviceId) {
      return realDeviceId;
    }

    // Return hashed version instead
    return this.hashString(realDeviceId);
  }

  /**
   * Hash string (one-way)
   */
  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `anon_${Math.abs(hash).toString(36)}`;
  }

  /**
   * Check if value contains PII
   */
  public containsPII(value: any): boolean {
    if (typeof value !== 'string') return false;

    return (
      this.EMAIL_PATTERN.test(value) ||
      this.PHONE_PATTERN.test(value) ||
      this.SSN_PATTERN.test(value) ||
      this.CREDIT_CARD_PATTERN.test(value)
    );
  }

  /**
   * Get safe user identifier (anonymous by default)
   */
  public getSafeUserId(userId?: string): string | undefined {
    if (!userId) return undefined;

    if (this.config.collectPII) {
      return userId;
    }

    // Return hashed version
    return this.hashString(userId);
  }

  /**
   * Validate that event doesn't contain PII
   */
  public validateEvent(event: any): { valid: boolean; violations: string[] } {
    const violations: string[] = [];

    if (event.userId && this.containsPII(event.userId)) {
      violations.push('userId contains PII');
    }

    if (event.properties) {
      for (const [key, value] of Object.entries(event.properties)) {
        if (this.isPIIField(key.toLowerCase()) && !this.config.collectPII) {
          violations.push(`Property "${key}" is PII but PII collection is disabled`);
        }

        if (typeof value === 'string' && this.containsPII(value)) {
          violations.push(`Property "${key}" contains PII pattern`);
        }
      }
    }

    return {
      valid: violations.length === 0,
      violations
    };
  }
}
