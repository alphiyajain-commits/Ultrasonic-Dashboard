import { useState } from 'react';
import { Check, KeyRound, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import type { ApiKeyStatus, IoTSettings, ThingSpeakChannel } from '../types/iot';
import { DEFAULT_SETTINGS } from '../types/iot';

interface SettingsPageProps {
  settings: IoTSettings;
  channel: ThingSpeakChannel | null;
  apiKeyStatus: ApiKeyStatus | null;
  onUpdateSettings: (next: IoTSettings) => void;
  onSaveReadApiKey: (key: string) => Promise<{ ok: boolean; message: string }>;
  onClearReadApiKey: () => Promise<{ ok: boolean; message: string }>;
}

export function SettingsPage({
  settings,
  channel,
  apiKeyStatus,
  onUpdateSettings,
  onSaveReadApiKey,
  onClearReadApiKey,
}: SettingsPageProps) {
  const [channelInput, setChannelInput] = useState(settings.channelId);
  const [readKeyInput, setReadKeyInput] = useState('');
  const [keyBusy, setKeyBusy] = useState(false);
  const [keyFeedback, setKeyFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [prefsSaved, setPrefsSaved] = useState(false);

  const patchSettings = (partial: Partial<IoTSettings>) => {
    const merged: IoTSettings = { ...settings, ...partial };
    // Keep thresholds logically ordered
    if (merged.criticalThresholdCm > merged.warningThresholdCm) {
      merged.warningThresholdCm = merged.criticalThresholdCm;
    }
    if (merged.warningThresholdCm > merged.maxRangeCm) {
      merged.warningThresholdCm = merged.maxRangeCm;
    }
    if (merged.parkingThresholdCm > merged.maxRangeCm) {
      merged.parkingThresholdCm = merged.maxRangeCm;
    }
    onUpdateSettings(merged);
    setPrefsSaved(true);
    window.setTimeout(() => setPrefsSaved(false), 1800);
  };

  const handleApplyChannelId = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = channelInput.trim();
    if (!/^\d{1,12}$/.test(cleaned)) return;
    patchSettings({ channelId: cleaned });
  };

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!readKeyInput.trim()) return;
    setKeyBusy(true);
    setKeyFeedback(null);
    const result = await onSaveReadApiKey(readKeyInput.trim());
    setKeyFeedback(result);
    if (result.ok) {
      setReadKeyInput('');
    }
    setKeyBusy(false);
  };

  const handleClearKey = async () => {
    setKeyBusy(true);
    setKeyFeedback(null);
    const result = await onClearReadApiKey();
    setKeyFeedback(result);
    setKeyBusy(false);
  };

  const isChannelValid = /^\d{1,12}$/.test(channelInput.trim());

  return (
    <div className="page-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            Sensor Calibration & ThingSpeak Configuration
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-white">
            Settings
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {prefsSaved && (
            <span className="inline-flex items-center gap-1 font-mono text-xs text-[#00FF66]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Preferences saved
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              onUpdateSettings(DEFAULT_SETTINGS);
              setChannelInput(DEFAULT_SETTINGS.channelId);
              setPrefsSaved(true);
              window.setTimeout(() => setPrefsSaved(false), 1800);
            }}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#A0A0A0] transition-colors hover:border-[#00FF66]/45 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Defaults
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Distance Threshold Configuration */}
        <section className="iot-card rounded-2xl p-6">
          <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            Parking & Alert Calibration
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold text-white">
            Distance Thresholds
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#A0A0A0]">
            Adjust these values according to your actual ultrasonic sensor mounting height and parking space dimensions.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="parking-threshold" className="font-medium text-white">
                  Parking Occupancy Threshold
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#00FF66]">
                  &le; {settings.parkingThresholdCm} cm = Occupied
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="parking-threshold"
                  type="range"
                  min={5}
                  max={settings.maxRangeCm}
                  step={1}
                  value={settings.parkingThresholdCm}
                  onChange={(e) => patchSettings({ parkingThresholdCm: Number(e.target.value) })}
                  className="flex-1 accent-[#00FF66]"
                />
                <input
                  type="number"
                  min={1}
                  max={settings.maxRangeCm}
                  value={settings.parkingThresholdCm}
                  onChange={(e) =>
                    patchSettings({
                      parkingThresholdCm: Math.max(1, Math.min(settings.maxRangeCm, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-20 rounded-lg border border-white/15 bg-[#050505] px-2.5 py-1.5 text-right font-mono text-xs text-white"
                  aria-label="Parking threshold in centimeters"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="warning-threshold" className="font-medium text-white">
                  Gauge Warning Threshold
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#FFB800]">
                  &le; {settings.warningThresholdCm} cm
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="warning-threshold"
                  type="range"
                  min={settings.criticalThresholdCm}
                  max={settings.maxRangeCm}
                  step={1}
                  value={settings.warningThresholdCm}
                  onChange={(e) => patchSettings({ warningThresholdCm: Number(e.target.value) })}
                  className="flex-1 accent-[#FFB800]"
                />
                <input
                  type="number"
                  min={settings.criticalThresholdCm}
                  max={settings.maxRangeCm}
                  value={settings.warningThresholdCm}
                  onChange={(e) =>
                    patchSettings({
                      warningThresholdCm: Math.max(
                        settings.criticalThresholdCm,
                        Math.min(settings.maxRangeCm, Number(e.target.value) || settings.criticalThresholdCm),
                      ),
                    })
                  }
                  className="w-20 rounded-lg border border-white/15 bg-[#050505] px-2.5 py-1.5 text-right font-mono text-xs text-white"
                  aria-label="Warning threshold in centimeters"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="critical-threshold" className="font-medium text-white">
                  Gauge Critical Threshold
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#FF3333]">
                  &le; {settings.criticalThresholdCm} cm
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="critical-threshold"
                  type="range"
                  min={1}
                  max={settings.warningThresholdCm}
                  step={1}
                  value={settings.criticalThresholdCm}
                  onChange={(e) => patchSettings({ criticalThresholdCm: Number(e.target.value) })}
                  className="flex-1 accent-[#FF3333]"
                />
                <input
                  type="number"
                  min={1}
                  max={settings.warningThresholdCm}
                  value={settings.criticalThresholdCm}
                  onChange={(e) =>
                    patchSettings({
                      criticalThresholdCm: Math.max(
                        1,
                        Math.min(settings.warningThresholdCm, Number(e.target.value) || 1),
                      ),
                    })
                  }
                  className="w-20 rounded-lg border border-white/15 bg-[#050505] px-2.5 py-1.5 text-right font-mono text-xs text-white"
                  aria-label="Critical threshold in centimeters"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="max-range" className="font-medium text-white">
                  Gauge Maximum Scale
                </label>
                <span className="font-mono font-semibold tabular-nums text-white">
                  0 – {settings.maxRangeCm} cm
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <input
                  id="max-range"
                  type="range"
                  min={50}
                  max={400}
                  step={10}
                  value={settings.maxRangeCm}
                  onChange={(e) => patchSettings({ maxRangeCm: Number(e.target.value) })}
                  className="flex-1 accent-[#00FF66]"
                />
                <input
                  type="number"
                  min={50}
                  max={500}
                  value={settings.maxRangeCm}
                  onChange={(e) =>
                    patchSettings({
                      maxRangeCm: Math.max(50, Math.min(500, Number(e.target.value) || 200)),
                    })
                  }
                  className="w-20 rounded-lg border border-white/15 bg-[#050505] px-2.5 py-1.5 text-right font-mono text-xs text-white"
                  aria-label="Gauge max range in centimeters"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Polling & Display Range */}
        <section className="iot-card rounded-2xl p-6">
          <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            Polling & Chart Display
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold text-white">
            Refresh & Data Range
          </h3>

          <div className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-medium text-white">
                Auto-Refresh Interval
              </label>
              <p className="mt-0.5 text-[11px] text-[#A0A0A0]">
                ThingSpeak free tier allows updates every 15 seconds.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[10, 15, 30, 60, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => patchSettings({ refreshIntervalSec: sec })}
                    className={`rounded-lg border px-3.5 py-2 font-mono text-xs font-medium transition-colors ${
                      settings.refreshIntervalSec === sec
                        ? 'border-[#00FF66] bg-[#00FF66]/15 text-[#00FF66]'
                        : 'border-white/15 bg-[#050505] text-[#A0A0A0] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-white">
                Chart Display Range (Feed Records)
              </label>
              <p className="mt-0.5 text-[11px] text-[#A0A0A0]">
                Number of latest ThingSpeak records fetched for charts and tables.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[10, 20, 40, 60, 100].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => patchSettings({ chartResultsCount: count })}
                    className={`rounded-lg border px-3.5 py-2 font-mono text-xs font-medium transition-colors ${
                      settings.chartResultsCount === count
                        ? 'border-[#00FF66] bg-[#00FF66]/15 text-[#00FF66]'
                        : 'border-white/15 bg-[#050505] text-[#A0A0A0] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5">
              <p className="text-xs font-medium text-white">ThingSpeak Channel Metadata</p>
              <div className="mt-2.5 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block text-[#A0A0A0]">Active Channel ID</span>
                  <span className="mt-0.5 block font-mono text-white">{settings.channelId}</span>
                </div>
                <div>
                  <span className="block text-[#A0A0A0]">Field Mapping</span>
                  <span className="mt-0.5 block font-mono text-white">
                    Field 1 ({channel?.field1 || 'Distance cm'})
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="block text-[#A0A0A0]">Endpoint (Server-Proxied)</span>
                  <span className="mt-0.5 block break-all font-mono text-[11px] text-[#A0A0A0]">
                    https://api.thingspeak.com/channels/{settings.channelId}/feeds.json?results={settings.chartResultsCount}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Channel ID Form */}
        <section className="iot-card rounded-2xl p-6">
          <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
            Cloud Feed Source
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold text-white">
            ThingSpeak Channel ID
          </h3>

          <form onSubmit={handleApplyChannelId} className="mt-4 space-y-4">
            <div>
              <label htmlFor="channel-id-input" className="block text-xs text-[#A0A0A0]">
                Numeric Channel ID (Default: 3626919)
              </label>
              <input
                id="channel-id-input"
                type="text"
                inputMode="numeric"
                value={channelInput}
                onChange={(e) => setChannelInput(e.target.value)}
                placeholder="3626919"
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#050505] px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-[#A0A0A0]/60 focus:border-[#00FF66]"
              />
              {!isChannelValid && (
                <p className="mt-1 text-xs text-[#FF3333]">
                  Enter a valid numeric ThingSpeak Channel ID.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!isChannelValid}
              className="rounded-lg border border-[#00FF66]/50 bg-[#00FF66]/15 px-4 py-2 text-xs font-semibold text-[#00FF66] transition-colors hover:bg-[#00FF66]/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Apply Channel ID
            </button>
          </form>
        </section>

        {/* Secure Read API Key Configuration */}
        <section className="iot-card rounded-2xl p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
                Private Channel Access
              </p>
              <h3 className="mt-1 font-display text-lg font-semibold text-white">
                Read API Key (Server-Side)
              </h3>
            </div>
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#00FF66]" aria-hidden="true" />
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#A0A0A0]">
            Keys are forwarded strictly to the server proxy and held in memory for this session—never saved in browser storage or returned to client code. For persistent private deployments, configure <span className="font-mono text-white">THINGSPEAK_READ_API_KEY</span> as a server secret. Never enter your Write API Key.
          </p>

          <div className="mt-3 rounded-lg border border-white/10 bg-[#050505] px-3.5 py-2.5 font-mono text-xs">
            <span className="text-[#A0A0A0]">Current Key Status: </span>
            {apiKeyStatus?.hasReadApiKey ? (
              <span className="font-semibold text-[#00FF66]">
                Configured ({apiKeyStatus.keySource === 'env' ? 'Server Secret' : 'Session Memory'})
              </span>
            ) : (
              <span className="font-semibold text-[#A0A0A0]">None (Public Read Mode)</span>
            )}
          </div>

          <form onSubmit={handleSaveKey} className="mt-4 space-y-3">
            <div>
              <label htmlFor="read-api-key" className="block text-xs text-[#A0A0A0]">
                ThingSpeak Read API Key
              </label>
              <div className="relative mt-1.5">
                <KeyRound
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A0A0A0]"
                  aria-hidden="true"
                />
                <input
                  id="read-api-key"
                  type="password"
                  autoComplete="off"
                  value={readKeyInput}
                  onChange={(e) => setReadKeyInput(e.target.value)}
                  placeholder="Enter READ API key (never WRITE key)"
                  className="w-full rounded-lg border border-white/15 bg-[#050505] py-2.5 pl-9 pr-3.5 font-mono text-xs text-white placeholder:text-[#A0A0A0]/60 focus:border-[#00FF66]"
                />
              </div>
            </div>

            {keyFeedback && (
              <p
                className={`text-xs ${keyFeedback.ok ? 'text-[#00FF66]' : 'text-[#FF3333]'}`}
              >
                {keyFeedback.message}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={keyBusy || !readKeyInput.trim()}
                className="rounded-lg border border-[#00FF66]/50 bg-[#00FF66]/15 px-4 py-2 text-xs font-semibold text-[#00FF66] transition-colors hover:bg-[#00FF66]/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {keyBusy ? 'Saving...' : 'Save Read API Key'}
              </button>

              {apiKeyStatus?.keySource === 'session' && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  disabled={keyBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF3333]/40 bg-[#FF3333]/10 px-3.5 py-2 text-xs font-medium text-[#FF3333] transition-colors hover:bg-[#FF3333]/20 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear Session Key
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
