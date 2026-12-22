import { Cpu, Database, Lock, Radio, Wifi } from 'lucide-react';
import type { IoTSettings } from '../types/iot';

interface AboutProjectPageProps {
  settings: IoTSettings;
}

export function AboutProjectPage({ settings }: AboutProjectPageProps) {
  return (
    <div className="page-enter space-y-6">
      <div>
        <p className="text-xs font-medium tracking-wider text-[#A0A0A0]">
          Documentation · Architecture & Hardware Reference
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-white">
          About Project
        </h2>
      </div>

      <section className="iot-card-featured rounded-2xl p-6 sm:p-7">
        <h3 className="font-display text-xl font-bold tracking-wide text-white">
          SMART CITY – Live IoT Monitoring System
        </h3>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#A0A0A0]">
          This web dashboard provides real-time ultrasonic distance telemetry and automated parking bay occupancy detection powered by an ESP32 microcontroller connected to ThingSpeak Cloud (Channel {settings.channelId}, Field 1). All displayed readings are fetched directly from ThingSpeak every {settings.refreshIntervalSec} seconds with zero simulated or fabricated sensor data.
        </p>

        {/* System Architecture SVG Diagram */}
        <div className="mt-6 overflow-x-auto rounded-xl border border-[#00FF66]/20 bg-[#050505] p-5">
          <svg
            viewBox="0 0 820 130"
            className="h-auto w-full min-w-[640px]"
            role="img"
            aria-label="IoT Data Pipeline from Ultrasonic Sensor to Smart City Dashboard"
          >
            {[
              { x: 16, label: 'HC-SR04', sub: 'Ultrasonic Sensor' },
              { x: 178, label: 'ESP32 MCU', sub: 'Wi-Fi Uploader' },
              { x: 340, label: 'ThingSpeak', sub: `Channel ${settings.channelId}` },
              { x: 502, label: 'Express Proxy', sub: 'Read-Key Safe' },
              { x: 664, label: 'React Dashboard', sub: 'Live Telemetry' },
            ].map((node, idx, arr) => (
              <g key={node.label}>
                <rect
                  x={node.x}
                  y="24"
                  width="136"
                  height="78"
                  rx="12"
                  fill="#101510"
                  stroke="rgba(0,255,102,0.5)"
                  strokeWidth="1.5"
                />
                <text
                  x={node.x + 68}
                  y="58"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="Chakra Petch, sans-serif"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + 68}
                  y="79"
                  textAnchor="middle"
                  fill="#00FF66"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.sub}
                </text>
                {idx < arr.length - 1 && (
                  <>
                    <line
                      x1={node.x + 136}
                      y1="63"
                      x2={node.x + 162}
                      y2="63"
                      stroke="#00FF66"
                      strokeWidth="1.5"
                    />
                    <polygon
                      points={`${node.x + 157},58 ${node.x + 164},63 ${node.x + 157},68`}
                      fill="#00FF66"
                    />
                  </>
                )}
              </g>
            ))}
          </svg>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="iot-card rounded-2xl p-6">
          <div className="flex items-center gap-2.5 text-[#00FF66]">
            <Cpu className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-white">Hardware Stack</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#A0A0A0]">
            <li>
              <span className="font-medium text-white">Microcontroller:</span> ESP32 development board with built-in 2.4 GHz Wi-Fi.
            </li>
            <li>
              <span className="font-medium text-white">Sensor Module:</span> Ultrasonic distance sensor measuring obstacle clearance in centimeters (cm).
            </li>
            <li>
              <span className="font-medium text-white">Transmission Cadence:</span> Periodic HTTPS POST updates every 15 seconds (aligned with ThingSpeak limits).
            </li>
          </ul>
        </section>

        <section className="iot-card rounded-2xl p-6">
          <div className="flex items-center gap-2.5 text-[#00FF66]">
            <Database className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-white">ThingSpeak Mapping</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#A0A0A0]">
            <li>
              <span className="font-medium text-white">Channel ID:</span>{' '}
              <span className="font-mono text-[#00FF66]">{settings.channelId}</span>
            </li>
            <li>
              <span className="font-medium text-white">Data Field:</span> Field 1 (Distance in centimeters)
            </li>
            <li>
              <span className="font-medium text-white">Deduplication:</span> Readings are merged and sorted strictly by ThingSpeak <span className="font-mono text-white">entry_id</span> to avoid duplicate graph entries.
            </li>
          </ul>
        </section>

        <section className="iot-card rounded-2xl p-6">
          <div className="flex items-center gap-2.5 text-[#00FF66]">
            <Radio className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-white">Threshold Logic</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#A0A0A0]">
            <li>
              <span className="font-medium text-white">Smart Parking Status:</span> Readings at or below the configurable threshold ({settings.parkingThresholdCm} cm) classify the bay as <span className="text-[#FF3333]">OCCUPIED</span>; readings above classify it as <span className="text-[#00FF66]">VACANT</span>.
            </li>
            <li>
              <span className="font-medium text-white">Gauge Severity Zones:</span> Critical (&le; {settings.criticalThresholdCm} cm), Warning (&le; {settings.warningThresholdCm} cm), and Normal (&gt; {settings.warningThresholdCm} cm).
            </li>
          </ul>
        </section>

        <section className="iot-card rounded-2xl p-6">
          <div className="flex items-center gap-2.5 text-[#00FF66]">
            <Lock className="h-5 w-5" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-white">Security Practices</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#A0A0A0]">
            <li>
              <span className="font-medium text-white">Read-Only Proxy:</span> Only ThingSpeak Read API Keys are accepted by the server proxy—Write API Keys are never embedded in the frontend.
            </li>
            <li>
              <span className="font-medium text-white">Strict Host Allowlist:</span> Server requests are strictly constrained to numeric channel IDs on <span className="font-mono text-white">api.thingspeak.com</span>.
            </li>
            <li>
              <span className="font-medium text-white">Honest Telemetry:</span> No dummy readings or fake statuses are rendered when offline or unauthorized.
            </li>
          </ul>
        </section>
      </div>

      <section className="iot-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 text-xs text-[#A0A0A0]">
        <span className="flex items-center gap-2">
          <Wifi className="h-4 w-4 text-[#00FF66]" aria-hidden="true" />
          If Channel {settings.channelId} returns <span className="font-mono text-white">-1</span>, make the channel public in ThingSpeak Sharing settings or enter your Read API Key in the Settings tab.
        </span>
      </section>
    </div>
  );
}
