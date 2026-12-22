import { AlertTriangle, KeyRound, RefreshCw, WifiOff } from 'lucide-react';
import type { ConnectionState, ThingSpeakErrorInfo } from '../types/iot';

interface ConnectionBannerProps {
  connectionState: ConnectionState;
  error: ThingSpeakErrorInfo | null;
  channelId: string;
  isFetching: boolean;
  onRetry: () => void;
  onOpenSettings: () => void;
}

export function ConnectionBanner({
  connectionState,
  error,
  channelId,
  isFetching,
  onRetry,
  onOpenSettings,
}: ConnectionBannerProps) {
  if (connectionState === 'connected' || connectionState === 'connecting') {
    return null;
  }

  const isOffline = connectionState === 'offline';
  const isEmpty = connectionState === 'empty';
  const needsKey =
    error?.errorCode === 'PRIVATE_OR_UNAUTHORIZED' ||
    error?.errorCode === 'INVALID_KEY_OR_CHANNEL';

  const borderColor = isOffline
    ? 'border-[#FF3333]/40 bg-[#FF3333]/[0.06]'
    : isEmpty
      ? 'border-[#FFB800]/40 bg-[#FFB800]/[0.06]'
      : 'border-[#FFB800]/45 bg-[#FFB800]/[0.07]';

  const title = isOffline
    ? 'No Internet Connection'
    : isEmpty
      ? `No Readings Found in Channel ${channelId}`
      : needsKey
        ? `ThingSpeak Access Required for Channel ${channelId}`
        : 'ThingSpeak Data Unavailable';

  const description = isOffline
    ? error?.message || 'Unable to reach ThingSpeak while offline. Retrying automatically when online.'
    : isEmpty
      ? 'ThingSpeak responded successfully, but no Field 1 ultrasonic distance entries exist yet for this channel. Verify that your ESP32 is uploading to Field 1.'
      : error?.message || 'Could not retrieve measurements from ThingSpeak right now.';

  return (
    <div
      role="alert"
      className={`rounded-2xl border p-4 sm:p-5 ${borderColor}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3.5">
          {isOffline ? (
            <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#FF3333]" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FFB800]" aria-hidden="true" />
          )}
          <div>
            <h3 className="font-display text-base font-semibold text-white">{title}</h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A0A0A0]">
              {description}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {(needsKey || isEmpty) && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#00FF66]/45 bg-[#00FF66]/10 px-3.5 py-2 text-xs font-semibold text-[#00FF66] transition-colors hover:bg-[#00FF66]/20"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Configure Read Key
            </button>
          )}
          <button
            type="button"
            onClick={onRetry}
            disabled={isFetching}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/20 bg-black/50 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-[#00FF66]/50 hover:text-[#00FF66] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Retry Now
          </button>
        </div>
      </div>
    </div>
  );
}
