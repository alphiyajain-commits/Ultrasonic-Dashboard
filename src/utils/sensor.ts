import type {
  DistanceSeverity,
  IoTSettings,
  ParkingState,
  RawThingSpeakFeed,
  SensorReading,
} from '../types/iot';

const SETTINGS_STORAGE_KEY = 'smart_city_iot_settings_v1';

export function loadSettings(): IoTSettings {
  const defaults: IoTSettings = {
    channelId: '3626919',
    refreshIntervalSec: 15,
    chartResultsCount: 20,
    parkingThresholdCm: 50,
    warningThresholdCm: 50,
    criticalThresholdCm: 25,
    maxRangeCm: 200,
  };
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<IoTSettings>;
    const channelId =
      typeof parsed.channelId === 'string' && /^\d{1,12}$/.test(parsed.channelId.trim())
        ? parsed.channelId.trim()
        : defaults.channelId;
    const refreshIntervalSec = clampNumber(parsed.refreshIntervalSec, 10, 300, 15);
    const chartResultsCount = [10, 20, 40, 60, 100].includes(Number(parsed.chartResultsCount))
      ? Number(parsed.chartResultsCount)
      : 20;
    const maxRangeCm = clampNumber(parsed.maxRangeCm, 20, 500, 200);
    const criticalThresholdCm = clampNumber(parsed.criticalThresholdCm, 1, maxRangeCm, 25);
    const warningThresholdCm = clampNumber(
      parsed.warningThresholdCm,
      criticalThresholdCm,
      maxRangeCm,
      50,
    );
    const parkingThresholdCm = clampNumber(parsed.parkingThresholdCm, 1, maxRangeCm, 50);

    return {
      channelId,
      refreshIntervalSec,
      chartResultsCount,
      parkingThresholdCm,
      warningThresholdCm,
      criticalThresholdCm,
      maxRangeCm,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: IoTSettings): void {
  try {
    // Only non-secret display preferences are persisted in localStorage.
    // Read API keys are never stored in browser storage.
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors silently
  }
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num * 10) / 10));
}

export function parseField1Value(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100) / 100;
}

export function normalizeFeeds(rawFeeds: RawThingSpeakFeed[]): SensorReading[] {
  const seen = new Set<string>();
  const normalized: SensorReading[] = [];

  for (const feed of rawFeeds) {
    const entryId = Number(feed.entry_id) || 0;
    const createdAt = feed.created_at || '';
    const dedupeKey = `${entryId}:${createdAt}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const parsedDate = createdAt ? new Date(createdAt) : null;
    const isValidDate = parsedDate !== null && !Number.isNaN(parsedDate.getTime());
    const distanceCm = parseField1Value(feed.field1);

    normalized.push({
      entryId,
      createdAt,
      timestampMs: isValidDate ? parsedDate.getTime() : 0,
      dateLabel: isValidDate
        ? parsedDate.toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
          })
        : '—',
      timeLabel: isValidDate
        ? parsedDate.toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          })
        : '—',
      axisTimeLabel: isValidDate
        ? parsedDate.toLocaleTimeString(undefined, {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          })
        : `#${entryId}`,
      distanceCm,
      rawField1: feed.field1 ?? null,
      isValid: distanceCm !== null,
    });
  }

  return normalized.sort((a, b) => {
    if (a.entryId !== b.entryId) return a.entryId - b.entryId;
    return a.timestampMs - b.timestampMs;
  });
}

export function mergeUniqueReadings(
  existing: SensorReading[],
  incoming: SensorReading[],
  maxKeep: number,
): SensorReading[] {
  const map = new Map<number, SensorReading>();
  for (const item of existing) {
    if (item.entryId > 0) map.set(item.entryId, item);
  }
  for (const item of incoming) {
    if (item.entryId > 0) map.set(item.entryId, item);
  }
  const merged = Array.from(map.values()).sort((a, b) => {
    if (a.entryId !== b.entryId) return a.entryId - b.entryId;
    return a.timestampMs - b.timestampMs;
  });
  return merged.slice(-Math.max(maxKeep, 20));
}

export function getDistanceSeverity(
  distanceCm: number | null,
  settings: IoTSettings,
): DistanceSeverity {
  if (distanceCm === null || !Number.isFinite(distanceCm)) return 'unavailable';
  if (distanceCm <= settings.criticalThresholdCm) return 'critical';
  if (distanceCm <= settings.warningThresholdCm) return 'warning';
  return 'normal';
}

export function getParkingState(
  distanceCm: number | null,
  settings: IoTSettings,
): ParkingState {
  if (distanceCm === null || !Number.isFinite(distanceCm)) return 'SENSOR UNAVAILABLE';
  return distanceCm <= settings.parkingThresholdCm ? 'OCCUPIED' : 'VACANT';
}

export function getSeverityLabel(severity: DistanceSeverity): string {
  switch (severity) {
    case 'normal':
      return 'Normal';
    case 'warning':
      return 'Warning';
    case 'critical':
      return 'Critical';
    default:
      return 'Unavailable';
  }
}

export function getSeverityColor(severity: DistanceSeverity): string {
  switch (severity) {
    case 'normal':
      return '#00FF66';
    case 'warning':
      return '#FFB800';
    case 'critical':
      return '#FF3333';
    default:
      return '#A0A0A0';
  }
}

export function formatDistance(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return value.toFixed(decimals);
}

export function formatFullTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unavailable';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function exportReadingsToCsv(
  readings: SensorReading[],
  settings: IoTSettings,
): void {
  const headers = [
    'Entry Number',
    'Date',
    'Time',
    'Distance (cm)',
    'Distance Status',
    'Parking Status',
    'ISO Timestamp',
  ];

  const escapeCsv = (cell: string | number) => {
    const str = String(cell);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = readings.map((r) => [
    r.entryId,
    r.dateLabel,
    r.timeLabel,
    r.distanceCm !== null ? r.distanceCm.toFixed(2) : '',
    getSeverityLabel(getDistanceSeverity(r.distanceCm, settings)),
    getParkingState(r.distanceCm, settings),
    r.createdAt,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsv).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `thingspeak_channel_${settings.channelId}_distance_${new Date().toISOString().slice(0, 10)}.csv`,
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
