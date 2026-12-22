import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ApiKeyStatus,
  ConnectionState,
  IoTSettings,
  RawThingSpeakFeed,
  SensorReading,
  ThingSpeakChannel,
  ThingSpeakErrorInfo,
  ThingSpeakMeta,
} from '../types/iot';
import { mergeUniqueReadings, normalizeFeeds } from '../utils/sensor';

interface UseThingSpeakResult {
  channel: ThingSpeakChannel | null;
  readings: SensorReading[];
  latestValidReading: SensorReading | null;
  connectionState: ConnectionState;
  error: ThingSpeakErrorInfo | null;
  meta: ThingSpeakMeta | null;
  apiKeyStatus: ApiKeyStatus | null;
  isFetching: boolean;
  lastAttemptAt: string | null;
  secondsUntilRefresh: number;
  refetch: () => Promise<void>;
  saveReadApiKey: (key: string) => Promise<{ ok: boolean; message: string }>;
  clearReadApiKey: () => Promise<{ ok: boolean; message: string }>;
}

export function useThingSpeak(settings: IoTSettings): UseThingSpeakResult {
  const [channel, setChannel] = useState<ThingSpeakChannel | null>(null);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [error, setError] = useState<ThingSpeakErrorInfo | null>(null);
  const [meta, setMeta] = useState<ThingSpeakMeta | null>(null);
  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [lastAttemptAt, setLastAttemptAt] = useState<string | null>(null);
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(settings.refreshIntervalSec);

  const activeChannelRef = useRef(settings.channelId);
  const requestSeqRef = useRef(0);

  const fetchKeyStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/thingspeak/status', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as ApiKeyStatus;
      setApiKeyStatus(data);
    } catch {
      // Ignore silent status check errors; feed endpoint surfaces connectivity state
    }
  }, []);

  // Clear stale readings when switching ThingSpeak channel IDs
  useEffect(() => {
    if (activeChannelRef.current !== settings.channelId) {
      activeChannelRef.current = settings.channelId;
      setReadings([]);
      setChannel(null);
      setError(null);
      setConnectionState('connecting');
    }
  }, [settings.channelId]);

  const fetchFeeds = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setIsFetching(true);
    setLastAttemptAt(new Date().toISOString());

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (seq !== requestSeqRef.current) return;
      setConnectionState('offline');
      setError({
        errorCode: 'OFFLINE',
        message: 'Your browser appears to be offline. Waiting for internet connectivity.',
      });
      setIsFetching(false);
      setSecondsUntilRefresh(settings.refreshIntervalSec);
      return;
    }

    try {
      const url = new URL('/api/thingspeak/feeds', window.location.origin);
      url.searchParams.set('channelId', settings.channelId);
      url.searchParams.set('results', String(settings.chartResultsCount));

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      const payload = await response.json().catch(() => null);
      if (seq !== requestSeqRef.current) return;

      if (!response.ok) {
        const errPayload = (payload || {}) as Partial<ThingSpeakErrorInfo>;
        setConnectionState('error');
        setError({
          errorCode: errPayload.errorCode || `HTTP_${response.status}`,
          message:
            errPayload.message ||
            `Unable to fetch data from ThingSpeak (HTTP ${response.status}).`,
          hasReadApiKey: errPayload.hasReadApiKey,
          keySource: errPayload.keySource,
        });
        if (typeof errPayload.hasReadApiKey === 'boolean') {
          setApiKeyStatus((prev) => ({
            defaultChannelId: prev?.defaultChannelId || settings.channelId,
            hasReadApiKey: Boolean(errPayload.hasReadApiKey),
            keySource: errPayload.keySource || (errPayload.hasReadApiKey ? 'session' : 'none'),
          }));
        }
        return;
      }

      const data = payload as {
        channel: ThingSpeakChannel | null;
        feeds: RawThingSpeakFeed[];
        meta: ThingSpeakMeta;
      };

      setChannel(data.channel || null);
      setMeta(data.meta || null);
      if (data.meta) {
        setApiKeyStatus((prev) => ({
          defaultChannelId: prev?.defaultChannelId || settings.channelId,
          hasReadApiKey: data.meta.hasReadApiKey,
          keySource: data.meta.keySource,
        }));
      }
      setError(null);

      const normalized = normalizeFeeds(Array.isArray(data.feeds) ? data.feeds : []);
      if (normalized.length === 0) {
        setReadings([]);
        setConnectionState('empty');
      } else {
        setReadings((prev) =>
          activeChannelRef.current === settings.channelId && prev.length > 0
            ? mergeUniqueReadings(prev, normalized, settings.chartResultsCount)
            : normalized.slice(-settings.chartResultsCount),
        );
        setConnectionState('connected');
      }
    } catch {
      if (seq !== requestSeqRef.current) return;
      setConnectionState('error');
      setError({
        errorCode: 'NETWORK_ERROR',
        message: 'Failed to reach the dashboard server proxy. Please check your connection.',
      });
    } finally {
      if (seq === requestSeqRef.current) {
        setIsFetching(false);
        setSecondsUntilRefresh(settings.refreshIntervalSec);
      }
    }
  }, [settings.channelId, settings.chartResultsCount, settings.refreshIntervalSec]);

  useEffect(() => {
    void fetchKeyStatus();
    void fetchFeeds();
  }, [fetchKeyStatus, fetchFeeds]);

  // Automatic polling interval + visible countdown
  useEffect(() => {
    setSecondsUntilRefresh(settings.refreshIntervalSec);

    const pollTimer = window.setInterval(() => {
      void fetchFeeds();
    }, settings.refreshIntervalSec * 1000);

    const tickTimer = window.setInterval(() => {
      setSecondsUntilRefresh((prev) => (prev > 1 ? prev - 1 : settings.refreshIntervalSec));
    }, 1000);

    return () => {
      window.clearInterval(pollTimer);
      window.clearInterval(tickTimer);
    };
  }, [fetchFeeds, settings.refreshIntervalSec]);

  // React to browser online/offline transitions
  useEffect(() => {
    const onOnline = () => {
      void fetchFeeds();
    };
    const onOffline = () => {
      setConnectionState('offline');
      setError({
        errorCode: 'OFFLINE',
        message: 'Internet connection lost. Waiting to reconnect to ThingSpeak.',
      });
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [fetchFeeds]);

  const saveReadApiKey = useCallback(
    async (readApiKey: string) => {
      try {
        const res = await fetch('/api/thingspeak/config', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'SmartCityIoT',
          },
          body: JSON.stringify({ readApiKey }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          error?: string;
          hasReadApiKey?: boolean;
          keySource?: 'env' | 'session' | 'none';
        };
        if (!res.ok) {
          return { ok: false, message: data.error || 'Unable to save Read API Key.' };
        }
        setApiKeyStatus((prev) => ({
          defaultChannelId: prev?.defaultChannelId || settings.channelId,
          hasReadApiKey: Boolean(data.hasReadApiKey),
          keySource: data.keySource || 'session',
        }));
        await fetchFeeds();
        return { ok: true, message: data.message || 'Read API Key saved securely.' };
      } catch {
        return { ok: false, message: 'Network error while saving Read API Key.' };
      }
    },
    [fetchFeeds, settings.channelId],
  );

  const clearReadApiKey = useCallback(async () => {
    try {
      const res = await fetch('/api/thingspeak/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SmartCityIoT',
        },
        body: JSON.stringify({ clear: true }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        hasReadApiKey?: boolean;
        keySource?: 'env' | 'session' | 'none';
      };
      setApiKeyStatus((prev) => ({
        defaultChannelId: prev?.defaultChannelId || settings.channelId,
        hasReadApiKey: Boolean(data.hasReadApiKey),
        keySource: data.keySource || 'none',
      }));
      await fetchFeeds();
      return { ok: true, message: data.message || 'Session Read API Key cleared.' };
    } catch {
      return { ok: false, message: 'Network error while clearing Read API Key.' };
    }
  }, [fetchFeeds, settings.channelId]);

  const latestValidReading = useMemo(() => {
    for (let i = readings.length - 1; i >= 0; i -= 1) {
      if (readings[i].isValid) return readings[i];
    }
    return null;
  }, [readings]);

  return {
    channel,
    readings,
    latestValidReading,
    connectionState,
    error,
    meta,
    apiKeyStatus,
    isFetching,
    lastAttemptAt,
    secondsUntilRefresh,
    refetch: fetchFeeds,
    saveReadApiKey,
    clearReadApiKey,
  };
}
