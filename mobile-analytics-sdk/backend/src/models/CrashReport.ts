/**
 * Crash Report Model
 */

import mongoose, { Schema, Document } from 'mongoose';

export interface ICrashReport extends Document {
  crashId: string;
  timestamp: number;
  exception: string;
  message: string;
  stackTrace: string;
  exceptionType: string;
  deviceInfo: any;
  appVersion: string;
  appBuild: string;
  appState: string;
  sessionId: string;
  userId?: string;
  currentScreen?: string;
  previousScreen?: string;
  screenHistory?: string[];
  availableMemoryAtCrash?: number;
  breadcrumbs: any[];
  customData?: Record<string, any>;
  tags?: string[];
  location?: any;
  aiAnalysis?: any;
  receivedAt: Date;
}

const CrashReportSchema: Schema = new Schema({
  crashId: { type: String, required: true, unique: true },
  timestamp: { type: Number, required: true, index: true },
  exception: { type: String, required: true, index: true },
  message: { type: String },
  stackTrace: { type: String },
  exceptionType: { type: String },
  deviceInfo: { type: Schema.Types.Mixed },
  appVersion: { type: String, index: true },
  appBuild: { type: String },
  appState: { type: String },
  sessionId: { type: String },
  userId: { type: String, index: true },
  currentScreen: { type: String },
  previousScreen: { type: String },
  screenHistory: [String],
  availableMemoryAtCrash: { type: Number },
  breadcrumbs: [Schema.Types.Mixed],
  customData: { type: Schema.Types.Mixed },
  tags: [String],
  location: { type: Schema.Types.Mixed },
  aiAnalysis: { type: Schema.Types.Mixed },
  receivedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

CrashReportSchema.index({ exception: 1, timestamp: -1 });
CrashReportSchema.index({ userId: 1, timestamp: -1 });

export const CrashReport = mongoose.model<ICrashReport>('CrashReport', CrashReportSchema);
