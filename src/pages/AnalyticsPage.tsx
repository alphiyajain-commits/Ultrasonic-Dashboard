import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ConnectionBanner } from '../components/ConnectionBanner';
import type {
  ConnectionState,
  IoTSettings,
  NavPage,
  SensorReading,
  ThingSpeakErrorInfo,
} from '../types/iot';
import { getDistanceSeverity, getParkingState } from '../utils/sensor';

interface AnalyticsPageProps {
  readings: SensorReading[];
  connectionState: ConnectionState;
  error: ThingSpeakErrorInfo | null;
  isFetching: boolean;
  settings: IoTSettings;
  onRetry: () => void;
  onNavigate: (page: NavPage) => void;
}

export function AnalyticsPage({
  readings,
  connectionState,
  error,
  isFetching,
  settings,
  onRetry,
  onNavigate,
}: AnalyticsPageProps) {
  const analytics = useMemo(() => {
    const valid = readings
      .map((r) => r.distanceCm)
      .filter((v): v is number => v !== null && Number.isFinite(v));

    if (valid.length === 0) return null;

    const sorted = [...valid].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const avg = valid.reduce((sum, v) => sum + v, 0) / valid.length;
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    const variance =
      valid.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / valid.length;
    const stdDev = Math.sqrt(variance);

    let occupiedCount = 0;
    let vacantCount = 0;
    let normalCount = 0;
    let warningCount = 0;
    let criticalCount = 0;

    for (const val of valid) {
      const pState = getParkingState(val, settings);
      if (pState === 'OCCUPIED') occupiedCount += 1;
      else if (pState === 'VACANT') vacantCount += 1;

      const sev = getDistanceSeverity(val, settings);
      if (sev === 'normal') normalCount += 1;
      else if (sev === 'warning') warningCount += 1;
      else if (sev === 'critical') criticalCount += 1;
    }

    const occupancyPct = (occupiedCount / valid.length) * 100;

    const statusBreakdown = [
      { label: 'Normal', count: normalCount, color: '#00FF66' },
      { label: 'Warning', count: warningCount, color: '#FFB800' },
      { label: 'Critical', count: criticalCount, color: '#FF3333' },
    ];

    const parkingBreakdown = [
      { label: 'Vacant', count: vacantCount, color: '#00FF66' },
      { label: 'Occupied', count: occupiedCount, color: '#FF3333' },
    ];

    return {
      count: valid.length,
      min,
      max,
      avg,
      median,
      stdDev,
      range: max - min,
      occupancyPct,
      statusBreakdown,
      parkingBreakdown,
    };
  }, [readings, settings]);

  return (
    <div className="page-enter space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
          Statistical Summary · Computed From Live ThingSpeak Feeds
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-white">
          Analytics
        </h2>
      </div>

      <ConnectionBanner
        connectionState={connectionState}
        error={error}
        channelId={settings.channelId}
        isFetching={isFetching}
        onRetry={onRetry}
        onOpenSettings={() => onNavigate('settings')}
      />

      {!analytics ? (
        <section className="iot-card flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <BarChart3 className="h-10 w-10 text-[#A0A0A0]/60" aria-hidden="true" />
          <h3 className="mt-4 font-display text-lg font-semibold text-white">
            No valid readings available for analytics
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A0A0A0]">
            Statistics and distributions are computed strictly from real ultrasonic distance values returned by ThingSpeak Channel {settings.channelId}. Once readings arrive, summary metrics and breakdowns will appear here.
          </p>
        </section>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="iot-card rounded-2xl p-5">
              <span className="text-xs text-[#A0A0A0]">Average Distance</span>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#39FF14]">
                {analytics.avg.toFixed(1)}{' '}
                <span className="text-xs font-normal text-[#A0A0A0]">cm</span>
              </p>
              <span className="mt-1 block font-mono text-[11px] text-[#A0A0A0]">
                {analytics.count} valid entries
              </span>
            </div>

            <div className="iot-card rounded-2xl p-5">
              <span className="text-xs text-[#A0A0A0]">Minimum / Maximum</span>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
                {analytics.min.toFixed(1)}–{analytics.max.toFixed(1)}
              </p>
              <span className="mt-1 block font-mono text-[11px] text-[#A0A0A0]">
                Range {analytics.range.toFixed(1)} cm
              </span>
            </div>

            <div className="iot-card rounded-2xl p-5">
              <span className="text-xs text-[#A0A0A0]">Median / Std Dev</span>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
                {analytics.median.toFixed(1)}{' '}
                <span className="text-xs font-normal text-[#A0A0A0]">cm</span>
              </p>
              <span className="mt-1 block font-mono text-[11px] text-[#A0A0A0]">
                &sigma; = {analytics.stdDev.toFixed(2)} cm
              </span>
            </div>

            <div className="iot-card rounded-2xl p-5">
              <span className="text-xs text-[#A0A0A0]">Observed Occupancy</span>
              <p
                className="mt-1.5 font-mono text-2xl font-bold tabular-nums"
                style={{ color: analytics.occupancyPct >= 50 ? '#FF3333' : '#00FF66' }}
              >
                {analytics.occupancyPct.toFixed(1)}%
              </p>
              <span className="mt-1 block font-mono text-[11px] text-[#A0A0A0]">
                Threshold &le; {settings.parkingThresholdCm} cm
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="iot-card rounded-2xl p-6">
              <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
                Alert Zone Distribution
              </p>
              <h3 className="mt-1 font-display text-lg font-semibold text-white">
                Readings by Severity
              </h3>
              <div className="mt-4 h-[260px] rounded-xl border border-[#00FF66]/15 bg-[#050505] p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.statusBreakdown}>
                    <CartesianGrid stroke="rgba(0,255,102,0.08)" strokeDasharray="3 4" />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#A0A0A0', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={{
                        backgroundColor: '#090d09',
                        border: '1px solid rgba(0,255,102,0.4)',
                        borderRadius: '8px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {analytics.statusBreakdown.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="iot-card rounded-2xl p-6">
              <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
                Configured Threshold Comparison
              </p>
              <h3 className="mt-1 font-display text-lg font-semibold text-white">
                Vacant vs. Occupied Samples
              </h3>
              <div className="mt-4 h-[260px] rounded-xl border border-[#00FF66]/15 bg-[#050505] p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.parkingBreakdown}>
                    <CartesianGrid stroke="rgba(0,255,102,0.08)" strokeDasharray="3 4" />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#A0A0A0', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={{
                        backgroundColor: '#090d09',
                        border: '1px solid rgba(0,255,102,0.4)',
                        borderRadius: '8px',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {analytics.parkingBreakdown.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
