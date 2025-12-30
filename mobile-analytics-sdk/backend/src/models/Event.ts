/**
 * Analytics Event Model
 */

import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
  eventId: string;
  eventName: string;
  timestamp: number;
  userId?: string;
  sessionId: string;
  properties?: Record<string, any>;
  userProperties?: Record<string, any>;
  deviceInfo?: {
    platform: string;
    osVersion: string;
    deviceModel: string;
    manufacturer?: string;
    screenResolution?: string;
    locale: string;
    timezone: string;
    networkType?: string;
    batteryLevel?: number;
    availableMemory?: number;
  };
  appInfo?: {
    appVersion: string;
    appBuild: string;
    appId: string;
  };
  receivedAt: Date;
}

const EventSchema: Schema = new Schema({
  eventId: { type: String, required: true, unique: true },
  eventName: { type: String, required: true, index: true },
  timestamp: { type: Number, required: true, index: true },
  userId: { type: String, index: true },
  sessionId: { type: String, index: true },
  properties: { type: Schema.Types.Mixed },
  userProperties: { type: Schema.Types.Mixed },
  deviceInfo: {
    platform: String,
    osVersion: String,
    deviceModel: String,
    manufacturer: String,
    screenResolution: String,
    locale: String,
    timezone: String,
    networkType: String,
    batteryLevel: Number,
    availableMemory: Number
  },
  appInfo: {
    appVersion: String,
    appBuild: String,
    appId: String
  },
  receivedAt: { type: Date, default: Date.now, index: true }
}, {
  timestamps: true
});

// Indexes for common queries
EventSchema.index({ eventName: 1, timestamp: -1 });
EventSchema.index({ userId: 1, timestamp: -1 });
EventSchema.index({ 'properties.city': 1, 'properties.state': 1 });
EventSchema.index({ 'deviceInfo.platform': 1 });

export const Event = mongoose.model<IEvent>('Event', EventSchema);
