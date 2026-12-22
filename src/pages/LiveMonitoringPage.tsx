import { Loader2, RefreshCw } from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { DistanceGauge } from '../components/DistanceGauge';
import type {
  ConnectionState,
  IoTSettings,
  NavPage,
  SensorReading,
  ThingSpeakChannel,
  ThingSpeakErrorInfo,
} from '../types/iot';
import {
  formatDistance,
  formatFullTimestamp,
  getDistanceSeverity,
  getParkingState,
  getSeverityColor,
  getSeverityLabel,
} from '../utils/sensor';

interface LiveMonitoringPageProps {
  channel: ThingSpeakChannel | null;
  readings: SensorReading[];
  latestValidReading: SensorReading | null;
  connectionState: ConnectionState;
  error: ThingSpeakErrorInfo | null;
  isFetching: boolean;
  lastAttemptAt: string | null;
  secondsUntilRefresh: number;
  settings: IoTSettings;
  onRetry: () => void;
  onNavigate: (page: NavPage) => void;
}

export function LiveMonitoringPage({
  channel,
  readings,
  latestValidReading,
  connectionState,
  error,
  isFetching,
  lastAttemptAt,
  secondsUntilRefresh,
  settings,
  onRetry,
  onNavigate,
}: LiveMonitoringPageProps) {
  const distanceCm = latestValidReading?.distanceCm ?? null;
  const severity = getDistanceSeverity(distanceCm, settings);
  const severityColor = getSeverityColor(severity);
  const severityLabel = getSeverityLabel(severity);
  const parkingState = getParkingState(distanceCm, settings);

  // Visual bay schematic position strictly proportional to actual measured distance
  const clampedRatio =
    distanceCm !== null
      ? Math.max(0.08, Math.min(0.92, distanceCm / Math.max(1, settings.maxRangeCm)))
      : null;
  const targetX = clampedRatio !== null ? 92 + clampedRatio * 340 : 410;
  const thresholdX =
    92 +
    Math.max(0.08, Math.min(0.92, settings.parkingThresholdCm / Math.max(1, settings.maxRangeCm))) *
      340;

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            Real-Time Ultrasonic Telemetry · Auto-Refresh {settings.refreshIntervalSec}s
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-white">
            Live Monitoring Console
          </h2>
        </div>

        <button
          type="button"
          onClick={onRetry}
          disabled={isFetching}
          className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#00FF66]/45 bg-[#00FF66]/10 px-4 py-2 text-xs font-semibold text-[#00FF66] transition-colors hover:bg-[#00FF66]/20 disabled:opacity-50"
        >
          {isFetching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Poll Now · Next in {secondsUntilRefresh}s
        </button>
      </div>

      <ConnectionBanner
        connectionState={connectionState}
        error={error}
        channelId={settings.channelId}
        isFetching={isFetching}
        onRetry={onRetry}
        onOpenSettings={() => onNavigate('settings')}
      />

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <section className="iot-card-featured flex flex-col items-center justify-center rounded-2xl p-6 sm:p-8 lg:col-span-6">
          <DistanceGauge distanceCm={distanceCm} settings={settings} size={300} />
        </section>

        <section className="iot-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-6">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
              Current Ultrasonic Readout
            </p>
            <div className="mt-2 flex items-baseline gap-3">
              <AnimatedNumber
                value={distanceCm}
                decimals={2}
                className="text-5xl font-bold tracking-tight text-[#39FF14]"
              />
              <span className="font-mono text-lg text-[#A0A0A0]">cm</span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 text-xs">
              <div>
                <span className="block text-[#A0A0A0]">Distance Severity</span>
                <span
                  className="mt-1 block font-mono text-sm font-semibold"
                  style={{ color: severityColor }}
                >
                  {severityLabel}
                </span>
              </div>
              <div>
                <span className="block text-[#A0A0A0]">Parking Detection</span>
                <span
                  className="mt-1 block font-mono text-sm font-semibold"
                  style={{
                    color:
                      parkingState === 'VACANT'
                        ? '#00FF66'
                        : parkingState === 'OCCUPIED'
                          ? '#FF3333'
                          : '#A0A0A0',
                  }}
                >
                  {parkingState}
                </span>
              </div>
              <div>
                <span className="block text-[#A0A0A0]">Latest Entry ID</span>
                <span className="mt-1 block font-mono font-semibold tabular-nums text-white">
                  {latestValidReading ? `#${latestValidReading.entryId}` : '—'}
                </span>
              </div>
              <div>
                <span className="block text-[#A0A0A0]">Raw Field 1 Value</span>
                <span className="mt-1 block font-mono font-medium tabular-nums text-white">
                  {latestValidReading?.rawField1 ?? '—'}
                </span>
              </div>
              <div className="col-span-2">
                <span className="block text-[#A0A0A0]">Last Valid Feed Time</span>
                <span className="mt-1 block font-mono font-medium tabular-nums text-white">
                  {formatFullTimestamp(latestValidReading?.createdAt)}
                </span>
              </div>
              <div className="col-span-2">
                <span className="block text-[#A0A0A0]">Last Poll Attempt</span>
                <span className="mt-1 block font-mono font-medium tabular-nums text-[#A0A0A0]">
                  {formatFullTimestamp(lastAttemptAt)} · {readings.length} valid/total records fetched
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-4 text-xs text-[#A0A0A0]">
            Channel: <span className="font-mono text-white">{channel?.name || settings.channelId}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Next ThingSpeak sync in <span className="font-mono text-[#00FF66]">{secondsUntilRefresh}s</span>
          </div>
        </section>
      </div>

      {/* Real-time Ultrasonic Beam Schematic */}
      <section className="iot-card rounded-2xl p-6" aria-label="Ultrasonic Sensor Distance Beam Schematic">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
              Live Proportional View · Threshold {settings.parkingThresholdCm} cm
            </p>
            <h3 className="mt-0.5 font-display text-lg font-semibold text-white">
              Parking Bay Ultrasonic Beam Visualizer
            </h3>
          </div>
          <span className="font-mono text-xs text-[#A0A0A0]">
            {distanceCm !== null ? `Measured: ${formatDistance(distanceCm, 1)} cm` : 'Awaiting sensor data'}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#00FF66]/15 bg-[#050505] p-4">
          <svg
            viewBox="0 0 540 170"
            className="h-auto w-full min-w-[460px]"
            role="img"
            aria-label="Schematic showing distance between ultrasonic sensor and detected object"
          >
            {/* Floor axis */}
            <line x1="30" y1="138" x2="510" y2="138" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />

            {/* Threshold vertical marker */}
            <line
              x1={thresholdX}
              y1="26"
              x2={thresholdX}
              y2="138"
              stroke="#FFB800"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x={thresholdX}
              y="19"
              textAnchor="middle"
              fill="#FFB800"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Threshold {settings.parkingThresholdCm} cm
            </text>

            {/* Ultrasonic sensor module housing */}
            <rect
              x="44"
              y="62"
              width="44"
              height="52"
              rx="6"
              fill="#101510"
              stroke="#00FF66"
              strokeWidth="1.5"
            />
            <circle cx="88" cy="76" r="6" fill="#050505" stroke="#00FF66" strokeWidth="1.5" />
            <circle cx="88" cy="100" r="6" fill="#050505" stroke="#00FF66" strokeWidth="1.5" />
            <text
              x="66"
              y="156"
              textAnchor="middle"
              fill="#A0A0A0"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              ESP32 Sensor
            </text>

            {/* Distance beam & wave arcs only when real distance is available */}
            {clampedRatio !== null ? (
              <>
                <line
                  x1="94"
                  y1="88"
                  x2={targetX - 10}
                  y2="88"
                  stroke={severityColor}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  style={{ transition: 'all 550ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
                {/* Detected surface/vehicle obstacle */}
                <rect
                  x={targetX - 8}
                  y="48"
                  width="54"
                  height="90"
                  rx="8"
                  fill={parkingState === 'OCCUPIED' ? 'rgba(255,51,51,0.18)' : 'rgba(0,255,102,0.14)'}
                  stroke={parkingState === 'OCCUPIED' ? '#FF3333' : '#00FF66'}
                  strokeWidth="2"
                  style={{ transition: 'all 550ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
                <text
                  x={targetX + 19}
                  y="92"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                  style={{ transition: 'all 550ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                >
                  {formatDistance(distanceCm, 1)}
                </text>
                <text
                  x={targetX + 19}
                  y="106"
                  textAnchor="middle"
                  fill="#A0A0A0"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  cm
                </text>
                <text
                  x={(94 + targetX - 10) / 2}
                  y="78"
                  textAnchor="middle"
                  fill={severityColor}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {parkingState}
                </text>
              </>
            ) : (
              <text
                x="300"
                y="90"
                textAnchor="middle"
                fill="#A0A0A0"
                fontSize="12"
                fontFamily="JetBrains Mono, monospace"
              >
                SENSOR UNAVAILABLE — Waiting for live Field 1 reading
              </text>
            )}

            {/* Max scale label */}
            <text
              x="472"
              y="156"
              textAnchor="middle"
              fill="#A0A0A0"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Max {settings.maxRangeCm} cm
            </text>
          </svg>
        </div>
      </section>
    </div>
  );
}
