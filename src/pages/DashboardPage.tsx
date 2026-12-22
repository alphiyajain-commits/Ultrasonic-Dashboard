import { ArrowRight, Clock, Cloud, Loader2, Radio, RefreshCw } from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { DistanceGauge } from '../components/DistanceGauge';
import { DistanceHistoryChart } from '../components/DistanceHistoryChart';
import { ParkingStatusCard } from '../components/ParkingStatusCard';
import { ReadingsTable } from '../components/ReadingsTable';
import type {
  ConnectionState,
  IoTSettings,
  NavPage,
  SensorReading,
  ThingSpeakChannel,
  ThingSpeakErrorInfo,
} from '../types/iot';
import {
  formatFullTimestamp,
  getDistanceSeverity,
  getSeverityColor,
  getSeverityLabel,
} from '../utils/sensor';

interface DashboardPageProps {
  channel: ThingSpeakChannel | null;
  readings: SensorReading[];
  latestValidReading: SensorReading | null;
  connectionState: ConnectionState;
  error: ThingSpeakErrorInfo | null;
  isFetching: boolean;
  secondsUntilRefresh: number;
  settings: IoTSettings;
  onRetry: () => void;
  onNavigate: (page: NavPage) => void;
}

export function DashboardPage({
  channel,
  readings,
  latestValidReading,
  connectionState,
  error,
  isFetching,
  secondsUntilRefresh,
  settings,
  onRetry,
  onNavigate,
}: DashboardPageProps) {
  const distanceCm = latestValidReading?.distanceCm ?? null;
  const severity = getDistanceSeverity(distanceCm, settings);
  const severityColor = getSeverityColor(severity);
  const severityLabel = getSeverityLabel(severity);

  const cloudStatusLabel =
    connectionState === 'connected'
      ? 'Connected'
      : connectionState === 'connecting'
        ? 'Connecting...'
        : connectionState === 'empty'
          ? 'Connected (No Feeds)'
          : connectionState === 'offline'
            ? 'Offline'
            : 'Connection Error';

  const cloudStatusColor =
    connectionState === 'connected'
      ? '#00FF66'
      : connectionState === 'connecting' || connectionState === 'empty'
        ? '#FFB800'
        : '#FF3333';

  return (
    <div className="page-enter space-y-6">
      <ConnectionBanner
        connectionState={connectionState}
        error={error}
        channelId={settings.channelId}
        isFetching={isFetching}
        onRetry={onRetry}
        onOpenSettings={() => onNavigate('settings')}
      />

      {/* Primary Hero Row: Central Ultrasonic Sensor Monitoring Card + Parking Status */}
      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
        <section
          className="iot-card-featured rounded-2xl p-6 sm:p-7 xl:col-span-8"
          aria-label="Ultrasonic Distance Monitoring"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
                Channel {settings.channelId} · Field 1 · Ultrasonic Sensor
              </p>
              <h2 className="mt-1 font-display text-xl font-bold tracking-wide text-white sm:text-2xl">
                ULTRASONIC DISTANCE MONITORING
              </h2>
            </div>

            <button
              type="button"
              onClick={onRetry}
              disabled={isFetching}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#00FF66]/35 bg-[#00FF66]/10 px-3.5 py-2 text-xs font-medium text-[#00FF66] transition-colors hover:bg-[#00FF66]/20 disabled:opacity-50"
            >
              {isFetching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isFetching ? 'Syncing...' : `Refresh (${secondsUntilRefresh}s)`}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            {/* Large Animated Distance Value */}
            <div className="flex flex-col justify-between md:col-span-6">
              <div>
                <span className="text-xs font-medium text-[#A0A0A0]">
                  Latest Valid Measurement
                </span>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <AnimatedNumber
                    value={distanceCm}
                    decimals={1}
                    className="text-5xl font-bold tracking-tight text-[#39FF14] sm:text-6xl"
                  />
                  <span className="font-mono text-xl font-medium text-[#A0A0A0]">
                    cm
                  </span>
                </div>

                {distanceCm === null && (
                  <p className="mt-2 text-xs leading-relaxed text-[#A0A0A0]">
                    {connectionState === 'connecting'
                      ? 'Waiting for first response from ThingSpeak...'
                      : 'No valid Field 1 distance reading available from ThingSpeak.'}
                  </p>
                )}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
                <div>
                  <span className="flex items-center gap-1.5 text-xs text-[#A0A0A0]">
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    Sensor Status
                  </span>
                  <span
                    className="mt-1 block font-mono text-sm font-semibold"
                    style={{ color: severityColor }}
                  >
                    {severityLabel}
                  </span>
                </div>

                <div>
                  <span className="flex items-center gap-1.5 text-xs text-[#A0A0A0]">
                    <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                    ThingSpeak Cloud
                  </span>
                  <span
                    className="mt-1 block font-mono text-sm font-semibold"
                    style={{ color: cloudStatusColor }}
                  >
                    {cloudStatusLabel}
                  </span>
                </div>

                <div className="sm:col-span-2">
                  <span className="flex items-center gap-1.5 text-xs text-[#A0A0A0]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Last Updated Timestamp
                  </span>
                  <span className="mt-1 block font-mono text-xs font-medium tabular-nums text-white">
                    {latestValidReading
                      ? `${formatFullTimestamp(latestValidReading.createdAt)} · Entry #${latestValidReading.entryId}`
                      : channel?.updated_at
                        ? formatFullTimestamp(channel.updated_at)
                        : 'No reading received yet'}
                  </span>
                </div>
              </div>
            </div>

            {/* Futuristic Circular Distance Gauge */}
            <div className="flex justify-center md:col-span-6">
              <DistanceGauge distanceCm={distanceCm} settings={settings} size={256} />
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-6 xl:col-span-4">
          <ParkingStatusCard
            distanceCm={distanceCm}
            settings={settings}
            onOpenSettings={() => onNavigate('settings')}
          />

          <section className="iot-card flex flex-1 flex-col justify-between rounded-2xl p-5">
            <div>
              <p className="text-xs font-medium text-[#A0A0A0]">Stream Summary</p>
              <div className="mt-3 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="block text-[#A0A0A0]">Channel Name</span>
                  <span className="mt-0.5 block truncate font-medium text-white">
                    {channel?.name || `Channel ${settings.channelId}`}
                  </span>
                </div>
                <div>
                  <span className="block text-[#A0A0A0]">Records Loaded</span>
                  <span className="mt-0.5 block font-mono font-semibold tabular-nums text-white">
                    {readings.length} / {settings.chartResultsCount}
                  </span>
                </div>
                <div>
                  <span className="block text-[#A0A0A0]">Polling Interval</span>
                  <span className="mt-0.5 block font-mono font-semibold tabular-nums text-[#00FF66]">
                    Every {settings.refreshIntervalSec}s
                  </span>
                </div>
                <div>
                  <span className="block text-[#A0A0A0]">Data Field</span>
                  <span className="mt-0.5 block font-mono font-medium text-white">
                    {channel?.field1 || 'Field 1 (cm)'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="mt-4 inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#00FF66] transition-colors hover:text-[#39FF14]"
            >
              Open Live Monitoring Console
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </section>
        </div>
      </div>

      {/* Live Recharts Distance History Graph */}
      <DistanceHistoryChart
        readings={readings}
        settings={settings}
        isLoading={isFetching && readings.length === 0}
        height={320}
      />

      {/* Recent Readings Table */}
      <div className="space-y-3">
        <ReadingsTable
          readings={readings}
          settings={settings}
          showSearch={false}
          title="Recent Sensor Readings"
          limit={8}
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00FF66] transition-colors hover:text-[#39FF14]"
          >
            View full historical log ({readings.length} entries)
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
