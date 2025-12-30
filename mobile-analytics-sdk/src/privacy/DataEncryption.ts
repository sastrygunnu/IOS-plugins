/**
 * Data Encryption for Privacy
 */

import CryptoJS from 'crypto-js';

export class DataEncryption {
  private secretKey: string;

  constructor(secretKey: string) {
    this.secretKey = secretKey;
  }

  /**
   * Encrypt data
   */
  public encryptData(data: any): string {
    const jsonString = JSON.stringify(data);
    return CryptoJS.AES.encrypt(jsonString, this.secretKey).toString();
  }

  /**
   * Decrypt data
   */
  public decryptData(encryptedData: string): any {
    const bytes = CryptoJS.AES.decrypt(encryptedData, this.secretKey);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedString);
  }

  /**
   * Hash sensitive data (one-way)
   */
  public hashData(data: string): string {
    return CryptoJS.SHA256(data).toString();
  }

  /**
   * Anonymize user ID
   */
  public anonymizeUserId(userId: string): string {
    return this.hashData(userId);
  }
}
