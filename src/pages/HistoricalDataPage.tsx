import { ConnectionBanner } from '../components/ConnectionBanner';
import { DistanceHistoryChart } from '../components/DistanceHistoryChart';
import { ReadingsTable } from '../components/ReadingsTable';
import type {
  ConnectionState,
  IoTSettings,
  NavPage,
  SensorReading,
  ThingSpeakErrorInfo,
} from '../types/iot';

interface HistoricalDataPageProps {
  readings: SensorReading[];
  connectionState: ConnectionState;
  error: ThingSpeakErrorInfo | null;
  isFetching: boolean;
  settings: IoTSettings;
  onRetry: () => void;
  onNavigate: (page: NavPage) => void;
}

export function HistoricalDataPage({
  readings,
  connectionState,
  error,
  isFetching,
  settings,
  onRetry,
  onNavigate,
}: HistoricalDataPageProps) {
  return (
    <div className="page-enter space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
          ThingSpeak Cloud Archive · Channel {settings.channelId}
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-white">
          Historical Data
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

      <DistanceHistoryChart
        readings={readings}
        settings={settings}
        isLoading={isFetching && readings.length === 0}
        height={360}
      />

      <ReadingsTable
        readings={readings}
        settings={settings}
        showSearch={true}
        title="Full Sensor Reading Log"
      />
    </div>
  );
}
