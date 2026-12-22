import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search } from 'lucide-react';
import type { IoTSettings, SensorReading } from '../types/iot';
import {
  exportReadingsToCsv,
  formatDistance,
  getDistanceSeverity,
  getParkingState,
  getSeverityColor,
  getSeverityLabel,
} from '../utils/sensor';

interface ReadingsTableProps {
  readings: SensorReading[];
  settings: IoTSettings;
  showSearch?: boolean;
  title?: string;
  limit?: number;
}

export function ReadingsTable({
  readings,
  settings,
  showSearch = true,
  title = 'Historical Sensor Readings',
  limit,
}: ReadingsTableProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'normal' | 'warning' | 'critical' | 'unavailable'>('all');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = readings.filter((r) => {
      const severity = getDistanceSeverity(r.distanceCm, settings);
      if (statusFilter !== 'all' && severity !== statusFilter) return false;
      if (!q) return true;
      return (
        String(r.entryId).includes(q) ||
        r.dateLabel.toLowerCase().includes(q) ||
        r.timeLabel.toLowerCase().includes(q) ||
        (r.distanceCm !== null && String(r.distanceCm).includes(q)) ||
        getSeverityLabel(severity).toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered].sort((a, b) =>
      sortDir === 'desc' ? b.entryId - a.entryId : a.entryId - b.entryId,
    );

    return typeof limit === 'number' ? sorted.slice(0, limit) : sorted;
  }, [readings, settings, query, statusFilter, sortDir, limit]);

  const canExport = rows.length > 0;

  return (
    <section className="iot-card rounded-2xl p-6" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            ThingSpeak Feed Records · {rows.length} shown
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold tracking-wide text-white">
            {title}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => exportReadingsToCsv(rows, settings)}
          disabled={!canExport}
          className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#00FF66]/40 bg-[#00FF66]/10 px-4 py-2 text-xs font-semibold text-[#00FF66] transition-colors hover:bg-[#00FF66]/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {showSearch && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A0A0A0]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search entry, date, time, or distance..."
              className="w-full rounded-lg border border-white/15 bg-[#050505] py-2 pl-9 pr-3 text-xs text-white placeholder:text-[#A0A0A0]/70 focus:border-[#00FF66]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#050505] p-1">
            {(['all', 'normal', 'warning', 'critical', 'unavailable'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-[#00FF66]/15 text-[#00FF66]'
                    : 'text-[#A0A0A0] hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-[#050505]">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-[#0b100b] text-[#A0A0A0]">
              <th className="px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap hover:text-white"
                >
                  Entry Number
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 text-right font-medium">Distance (cm)</th>
              <th className="px-4 py-3 font-medium">Sensor Status</th>
              <th className="px-4 py-3 font-medium">Parking State</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#A0A0A0]">
                  {readings.length === 0
                    ? 'No ThingSpeak readings received yet. Connect to a public channel or configure your Read API Key in Settings.'
                    : 'No records match the current search or filter.'}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const severity = getDistanceSeverity(row.distanceCm, settings);
                const severityColor = getSeverityColor(severity);
                const severityLabel = getSeverityLabel(severity);
                const parkingState = getParkingState(row.distanceCm, settings);
                const glyph =
                  severity === 'normal'
                    ? '●'
                    : severity === 'warning'
                      ? '▲'
                      : severity === 'critical'
                        ? '✖'
                        : '○';

                return (
                  <tr
                    key={`${row.entryId}-${row.createdAt}`}
                    className="border-b border-white/5 transition-colors hover:bg-[#00FF66]/[0.04]"
                  >
                    <td className="px-4 py-3 font-mono tabular-nums text-white">
                      #{row.entryId}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#A0A0A0]">
                      {row.dateLabel}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#A0A0A0]">
                      {row.timeLabel}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                      {row.distanceCm !== null ? `${formatDistance(row.distanceCm, 2)}` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono font-medium" style={{ color: severityColor }}>
                      <span aria-hidden="true" className="mr-1.5">
                        {glyph}
                      </span>
                      {severityLabel}
                    </td>
                    <td
                      className="px-4 py-3 font-mono font-medium"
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
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
