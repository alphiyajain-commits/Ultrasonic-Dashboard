export type NavPage =
  | 'dashboard'
  | 'live'
  | 'history'
  | 'analytics'
  | 'settings'
  | 'about';

export type DistanceSeverity = 'normal' | 'warning' | 'critical' | 'unavailable';

export type ParkingState = 'VACANT' | 'OCCUPIED' | 'SENSOR UNAVAILABLE';

export type ConnectionState =
  | 'connecting'
  | 'connected'
  | 'empty'
  | 'error'
  | 'offline';

export interface ThingSpeakChannel {
  id: number | string;
  name: string;
  description: string;
  field1: string;
  created_at: string | null;
  updated_at: string | null;
  last_entry_id: number | null;
}

export interface RawThingSpeakFeed {
  entry_id: number;
  created_at: string;
  field1: string | null;
}

export interface SensorReading {
  entryId: number;
  createdAt: string;
  timestampMs: number;
  dateLabel: string;
  timeLabel: string;
  axisTimeLabel: string;
  distanceCm: number | null;
  rawField1: string | null;
  isValid: boolean;
}

export interface ThingSpeakMeta {
  fetchedAt: string;
  channelId: string;
  resultsRequested: number;
  hasReadApiKey: boolean;
  keySource: 'env' | 'session' | 'none';
}

export interface IoTSettings {
  channelId: string;
  refreshIntervalSec: number;
  chartResultsCount: number;
  parkingThresholdCm: number;
  warningThresholdCm: number;
  criticalThresholdCm: number;
  maxRangeCm: number;
}

export interface ThingSpeakErrorInfo {
  errorCode: string;
  message: string;
  hasReadApiKey?: boolean;
  keySource?: 'env' | 'session' | 'none';
}

export interface ApiKeyStatus {
  defaultChannelId: string;
  hasReadApiKey: boolean;
  keySource: 'env' | 'session' | 'none';
}

export const DEFAULT_SETTINGS: IoTSettings = {
  channelId: '3626919',
  refreshIntervalSec: 15,
  chartResultsCount: 20,
  parkingThresholdCm: 50,
  warningThresholdCm: 50,
  criticalThresholdCm: 25,
  maxRangeCm: 200,
};
