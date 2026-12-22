import { Car, CheckCircle2, HelpCircle, SlidersHorizontal } from 'lucide-react';
import type { IoTSettings } from '../types/iot';
import { formatDistance, getParkingState } from '../utils/sensor';

interface ParkingStatusCardProps {
  distanceCm: number | null;
  settings: IoTSettings;
  onOpenSettings: () => void;
}

export function ParkingStatusCard({
  distanceCm,
  settings,
  onOpenSettings,
}: ParkingStatusCardProps) {
  const parkingState = getParkingState(distanceCm, settings);

  const visual =
    parkingState === 'VACANT'
      ? {
          color: '#00FF66',
          bgTint: 'rgba(0, 255, 102, 0.08)',
          borderTint: 'rgba(0, 255, 102, 0.35)',
          icon: <CheckCircle2 className="h-7 w-7 text-[#00FF66]" aria-hidden="true" />,
          summary: `Measured distance (${formatDistance(distanceCm)} cm) exceeds the ${settings.parkingThresholdCm} cm occupancy threshold.`,
        }
      : parkingState === 'OCCUPIED'
        ? {
            color: '#FF3333',
            bgTint: 'rgba(255, 51, 51, 0.09)',
            borderTint: 'rgba(255, 51, 51, 0.4)',
            icon: <Car className="h-7 w-7 text-[#FF3333]" aria-hidden="true" />,
            summary: `Vehicle or object detected at ${formatDistance(distanceCm)} cm, within the ${settings.parkingThresholdCm} cm occupancy threshold.`,
          }
        : {
            color: '#A0A0A0',
            bgTint: 'rgba(160, 160, 160, 0.08)',
            borderTint: 'rgba(160, 160, 160, 0.25)',
            icon: <HelpCircle className="h-7 w-7 text-[#A0A0A0]" aria-hidden="true" />,
            summary: 'No valid Field 1 ultrasonic distance reading is currently available from ThingSpeak.',
          };

  return (
    <section
      className="iot-card flex flex-col justify-between rounded-2xl p-6"
      aria-label="Smart Parking Status"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
              Bay Detection
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold tracking-wide text-white">
              SMART PARKING STATUS
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#00FF66]/25 px-3 py-1.5 text-xs font-medium text-[#00FF66] transition-colors hover:border-[#00FF66]/60 hover:bg-[#00FF66]/10"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Threshold
          </button>
        </div>

        <div
          className="mt-5 flex items-center gap-4 rounded-xl border p-4 transition-colors duration-200"
          style={{
            backgroundColor: visual.bgTint,
            borderColor: visual.borderTint,
          }}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/50">
            {visual.icon}
          </div>
          <div className="min-w-0">
            <p
              className="font-display text-2xl font-bold tracking-wider"
              style={{ color: visual.color }}
            >
              {parkingState}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#A0A0A0]">
              {visual.summary}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 text-xs">
        <div>
          <span className="block text-[#A0A0A0]">Occupied Rule</span>
          <span className="mt-0.5 block font-mono font-medium tabular-nums text-white">
            &le; {settings.parkingThresholdCm} cm
          </span>
        </div>
        <div>
          <span className="block text-[#A0A0A0]">Vacant Rule</span>
          <span className="mt-0.5 block font-mono font-medium tabular-nums text-white">
            &gt; {settings.parkingThresholdCm} cm
          </span>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-[#A0A0A0]">
        Parking threshold can be adjusted in Settings to match your actual ultrasonic sensor mounting height and bay geometry.
      </p>
    </section>
  );
}
