import { Activity, Loader2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IoTSettings, SensorReading } from '../types/iot';
import { getDistanceSeverity, getSeverityColor, getSeverityLabel } from '../utils/sensor';

interface DistanceHistoryChartProps {
  readings: SensorReading[];
  settings: IoTSettings;
  isLoading: boolean;
  height?: number;
  title?: string;
}

interface ChartPoint {
  entryId: number;
  axisTimeLabel: string;
  dateLabel: string;
  timeLabel: string;
  distanceCm: number;
  severity: string;
  severityColor: string;
}

export function DistanceHistoryChart({
  readings,
  settings,
  isLoading,
  height = 310,
  title = 'ULTRASONIC SENSOR – DISTANCE HISTORY',
}: DistanceHistoryChartProps) {
  const validPoints: ChartPoint[] = readings
    .filter((r) => r.distanceCm !== null)
    .map((r) => {
      const severity = getDistanceSeverity(r.distanceCm, settings);
      return {
        entryId: r.entryId,
        axisTimeLabel: r.axisTimeLabel,
        dateLabel: r.dateLabel,
        timeLabel: r.timeLabel,
        distanceCm: r.distanceCm as number,
        severity: getSeverityLabel(severity),
        severityColor: getSeverityColor(severity),
      };
    });

  const maxObserved = validPoints.reduce((acc, p) => Math.max(acc, p.distanceCm), 0);
  const yMax = Math.max(
    Math.ceil(Math.max(maxObserved * 1.15, settings.parkingThresholdCm * 1.2, 50) / 10) * 10,
    50,
  );

  return (
    <section
      className="iot-card rounded-2xl p-6"
      aria-label={title}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            Field 1 Time Series · Last {settings.chartResultsCount} Records
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold tracking-wide text-white">
            {title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#A0A0A0]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-[#00FF66]" aria-hidden="true" />
            Distance (cm)
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-[#FFB800]" aria-hidden="true" />
            Threshold ({settings.parkingThresholdCm} cm)
          </span>
        </div>
      </div>

      <div
        className="w-full rounded-xl border border-[#00FF66]/15 bg-[#050505] p-3"
        style={{ height }}
      >
        {validPoints.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            {isLoading ? (
              <>
                <Loader2 className="h-7 w-7 animate-spin text-[#00FF66]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-white">
                  Fetching ThingSpeak distance history...
                </p>
                <p className="mt-1 text-xs text-[#A0A0A0]">
                  Channel {settings.channelId} · Field 1
                </p>
              </>
            ) : (
              <>
                <Activity className="h-8 w-8 text-[#A0A0A0]/60" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-white">
                  No valid distance history available
                </p>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-[#A0A0A0]">
                  The chart only plots verified Field 1 measurements returned by ThingSpeak. No simulated readings are generated when the stream is unavailable.
                </p>
              </>
            )}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={validPoints}
              margin={{ top: 14, right: 18, left: 0, bottom: 6 }}
            >
              <CartesianGrid stroke="rgba(0, 255, 102, 0.09)" strokeDasharray="3 4" />
              <XAxis
                dataKey="axisTimeLabel"
                stroke="#6b726b"
                tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                tickLine={{ stroke: '#334033' }}
                minTickGap={24}
              />
              <YAxis
                stroke="#6b726b"
                domain={[0, yMax]}
                tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                tickLine={{ stroke: '#334033' }}
                width={52}
                unit=" cm"
              />
              <Tooltip
                cursor={{ stroke: 'rgba(0,255,102,0.45)', strokeWidth: 1, strokeDasharray: '4 4' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const point = payload[0].payload as ChartPoint;
                  return (
                    <div className="rounded-lg border border-[#00FF66]/45 bg-[#090d09]/95 px-3.5 py-2.5 shadow-xl">
                      <p className="font-mono text-[11px] text-[#A0A0A0]">
                        Entry #{point.entryId} · {point.dateLabel}
                      </p>
                      <p className="mt-1 font-mono text-base font-bold tabular-nums text-[#39FF14]">
                        {point.distanceCm.toFixed(2)} cm
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-4 font-mono text-[11px]">
                        <span className="text-[#A0A0A0]">{point.timeLabel}</span>
                        <span style={{ color: point.severityColor }}>{point.severity}</span>
                      </div>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={settings.parkingThresholdCm}
                stroke="#FFB800"
                strokeDasharray="5 5"
                strokeWidth={1.25}
              />
              <ReferenceLine
                y={settings.criticalThresholdCm}
                stroke="#FF3333"
                strokeDasharray="3 5"
                strokeOpacity={0.75}
                strokeWidth={1}
              />
              <Line
                type="monotone"
                dataKey="distanceCm"
                name="Distance (cm)"
                stroke="#00FF66"
                strokeWidth={2.5}
                isAnimationActive={true}
                animationDuration={650}
                dot={{ r: 3.5, fill: '#39FF14', stroke: '#050505', strokeWidth: 1.5 }}
                activeDot={{
                  r: 6,
                  fill: '#39FF14',
                  stroke: '#00FF66',
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
