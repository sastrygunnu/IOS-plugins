import mongoose, { Schema, Document } from 'mongoose';

export interface IRemoteConfig extends Document {
  key: string;
  value: any;
  type: 'string' | 'number' | 'boolean' | 'json';
  enabled: boolean;
  lastUpdated: Date;
}

const RemoteConfigSchema: Schema = new Schema({
  key: { type: String, required: true, unique: true },
  value: { type: Schema.Types.Mixed, required: true },
  type: { type: String, enum: ['string', 'number', 'boolean', 'json'], default: 'string' },
  enabled: { type: Boolean, default: true },
  lastUpdated: { type: Date, default: Date.now }
});

export const RemoteConfigModel = mongoose.model<IRemoteConfig>('RemoteConfig', RemoteConfigSchema);
