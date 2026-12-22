import type { IoTSettings } from '../types/iot';
import {
  getDistanceSeverity,
  getSeverityColor,
  getSeverityLabel,
} from '../utils/sensor';
import { AnimatedNumber } from './AnimatedNumber';

interface DistanceGaugeProps {
  distanceCm: number | null;
  settings: IoTSettings;
  size?: number;
}

export function DistanceGauge({ distanceCm, settings, size = 272 }: DistanceGaugeProps) {
  const severity = getDistanceSeverity(distanceCm, settings);
  const strokeColor = getSeverityColor(severity);
  const statusLabel = getSeverityLabel(severity);

  const cx = 140;
  const cy = 140;
  const radius = 108;
  const startAngle = 135;
  const sweepAngle = 270;

  const normalizedRatio =
    distanceCm !== null && Number.isFinite(distanceCm)
      ? Math.max(0, Math.min(1, distanceCm / Math.max(1, settings.maxRangeCm)))
      : 0;

  const circumference = 2 * Math.PI * radius;
  const arcLength = (sweepAngle / 360) * circumference;
  const dashOffset = arcLength * (1 - normalizedRatio);

  const toCartesian = (angleDeg: number, r: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  // Convert value to point along gauge arc (shifted so 0 deg = 12 o'clock)
  const valueToAngle = (val: number) =>
    startAngle + 90 + Math.max(0, Math.min(1, val / Math.max(1, settings.maxRangeCm))) * sweepAngle;

  const criticalMarker = toCartesian(valueToAngle(settings.criticalThresholdCm), radius);
  const warningMarker = toCartesian(valueToAngle(settings.warningThresholdCm), radius);

  const ticks = Array.from({ length: 19 }, (_, idx) => {
    const fraction = idx / 18;
    const angle = startAngle + 90 + fraction * sweepAngle;
    const isMajor = idx % 3 === 0;
    const p1 = toCartesian(angle, radius - (isMajor ? 18 : 13));
    const p2 = toCartesian(angle, radius - 7);
    return { idx, p1, p2, isMajor };
  });

  const severityGlyph =
    severity === 'normal'
      ? '●'
      : severity === 'warning'
        ? '▲'
        : severity === 'critical'
          ? '✖'
          : '○';

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size, maxWidth: '100%' }}
      >
        <svg
          viewBox="0 0 280 280"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={
            distanceCm !== null
              ? `Distance gauge reading ${distanceCm.toFixed(1)} centimeters, status ${statusLabel}`
              : 'Distance gauge awaiting valid sensor reading'
          }
        >
          <defs>
            <filter id="gauge-neon-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer hairline ring */}
          <circle
            cx={cx}
            cy={cy}
            r={radius + 14}
            fill="none"
            stroke="rgba(0,255,102,0.12)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />

          {/* Calibrated radial tick marks */}
          {ticks.map((tick) => (
            <line
              key={tick.idx}
              x1={tick.p1.x}
              y1={tick.p1.y}
              x2={tick.p2.x}
              y2={tick.p2.y}
              stroke={tick.isMajor ? 'rgba(255,255,255,0.45)' : 'rgba(160,160,160,0.22)'}
              strokeWidth={tick.isMajor ? 2 : 1}
              strokeLinecap="round"
            />
          ))}

          {/* Base arc track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
          />

          {/* Animated active progress arc */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={distanceCm !== null ? dashOffset : arcLength}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
            filter={distanceCm !== null ? 'url(#gauge-neon-glow)' : undefined}
            style={{
              transition: 'stroke-dashoffset 650ms cubic-bezier(0.16, 1, 0.3, 1), stroke 250ms ease',
            }}
          />

          {/* Threshold reference markers on arc */}
          <circle
            cx={criticalMarker.x}
            cy={criticalMarker.y}
            r="4.5"
            fill="#FF3333"
            stroke="#050505"
            strokeWidth="2"
          >
            <title>Critical threshold: {settings.criticalThresholdCm} cm</title>
          </circle>
          <circle
            cx={warningMarker.x}
            cy={warningMarker.y}
            r="4.5"
            fill="#FFB800"
            stroke="#050505"
            strokeWidth="2"
          >
            <title>Warning threshold: {settings.warningThresholdCm} cm</title>
          </circle>
        </svg>

        {/* Center digital readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2 text-center">
          <span className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            Ultrasonic Range
          </span>
          <div className="mt-1 flex items-baseline justify-center gap-1.5">
            <AnimatedNumber
              value={distanceCm}
              decimals={1}
              className="text-4xl font-bold tracking-tight text-white sm:text-[42px]"
            />
            <span className="font-mono text-sm font-medium text-[#A0A0A0]">cm</span>
          </div>
          <div
            className="mt-2.5 flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide"
            style={{ color: strokeColor }}
          >
            <span aria-hidden="true">{severityGlyph}</span>
            <span>{statusLabel}</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-[#A0A0A0]">
            Scale 0 – {settings.maxRangeCm} cm
          </span>
        </div>
      </div>

      {/* Threshold legend underneath (unboxed clean metadata) */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 font-mono text-[11px] text-[#A0A0A0]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-[#FF3333]" aria-hidden="true" />
          Critical &le; {settings.criticalThresholdCm} cm
        </span>
        <span aria-hidden="true">·</span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-[#FFB800]" aria-hidden="true" />
          Warning &le; {settings.warningThresholdCm} cm
        </span>
        <span aria-hidden="true">·</span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-[#00FF66]" aria-hidden="true" />
          Normal &gt; {settings.warningThresholdCm} cm
        </span>
      </div>
    </div>
  );
}
