import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Cloud,
  Info,
  LayoutDashboard,
  Menu,
  Radio,
  Settings,
  X,
} from 'lucide-react';
import { useThingSpeak } from './hooks/useThingSpeak';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoricalDataPage } from './pages/HistoricalDataPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { SettingsPage } from './pages/SettingsPage';
import type { IoTSettings, NavPage } from './types/iot';
import { formatFullTimestamp, loadSettings, saveSettings } from './utils/sensor';

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live', label: 'Live Monitoring', icon: Radio },
  { id: 'history', label: 'Historical Data', icon: Clock },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About Project', icon: Info },
];

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState<IoTSettings>(() => loadSettings());
  const [now, setNow] = useState(() => new Date());

  const {
    channel,
    readings,
    latestValidReading,
    connectionState,
    error,
    apiKeyStatus,
    isFetching,
    lastAttemptAt,
    secondsUntilRefresh,
    refetch,
    saveReadApiKey,
    clearReadApiKey,
  } = useThingSpeak(settings);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleUpdateSettings = (next: IoTSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentDateStr = now.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
  const currentTimeStr = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const liveBadge =
    connectionState === 'connected'
      ? { label: 'LIVE CONNECTION', color: '#00FF66', pulse: true }
      : connectionState === 'connecting'
        ? { label: 'CONNECTING', color: '#FFB800', pulse: false }
        : connectionState === 'empty'
          ? { label: 'NO FEEDS YET', color: '#FFB800', pulse: false }
          : connectionState === 'offline'
            ? { label: 'OFFLINE', color: '#FF3333', pulse: false }
            : { label: 'DISCONNECTED', color: '#FF3333', pulse: false };

  return (
    <div className="iot-grid-bg min-h-screen bg-[#050505] text-white">
      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex min-h-screen">
        {/* Sidebar Navigation */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-[#00FF66]/20 bg-[#070a07]/95 backdrop-blur-xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
          aria-label="Sidebar Navigation"
        >
          <div className="flex items-center justify-between border-b border-[#00FF66]/15 px-5 py-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 shrink-0 text-[#00FF66]" aria-hidden="true" />
                <span className="font-display text-lg font-bold tracking-wider text-white">
                  SMART CITY
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono text-[10px] tracking-widest text-[#00FF66]/85">
                IoT MONITORING
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 text-[#A0A0A0] hover:bg-white/5 hover:text-white lg:hidden"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 px-3 py-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'border border-[#00FF66]/40 bg-[#00FF66]/12 text-[#39FF14]'
                      : 'border border-transparent text-[#A0A0A0] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#39FF14]' : 'text-[#A0A0A0]'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact ThingSpeak Channel Context */}
          <div className="border-t border-[#00FF66]/15 px-5 py-4 text-xs">
            <div className="flex items-center justify-between text-[#A0A0A0]">
              <span>Channel ID</span>
              <span className="font-mono font-semibold text-white">{settings.channelId}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[#A0A0A0]">
              <span>Refresh Rate</span>
              <span className="font-mono text-[#00FF66]">{settings.refreshIntervalSec}s</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[#A0A0A0]">
              <span>Data Field</span>
              <span className="font-mono text-white">Field 1 (cm)</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="sticky top-0 z-30 border-b border-[#00FF66]/15 bg-[#050505]/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="rounded-lg border border-white/15 p-2 text-white hover:border-[#00FF66]/50 hover:text-[#00FF66] lg:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <div>
                  <h1 className="neon-title-shimmer font-display text-xl font-bold leading-tight tracking-wider sm:text-2xl">
                    SMART CITY · IoT LIVE MONITORING SYSTEM
                  </h1>
                  <p className="mt-0.5 text-xs text-[#A0A0A0]">
                    Real-Time Ultrasonic Sensor Monitoring
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-white/80">
                      <Cloud className="h-3 w-3 text-[#00FF66]" aria-hidden="true" />
                      ThingSpeak Cloud
                    </span>
                  </p>
                </div>
              </div>

              {/* Real Live Telemetry Status & Clock (Clean Unboxed Metadata) */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                <div className="flex items-center gap-2 font-mono font-semibold" style={{ color: liveBadge.color }}>
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full ${liveBadge.pulse ? 'live-pulse' : ''}`}
                    style={{ backgroundColor: liveBadge.color }}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap tracking-wide">{liveBadge.label}</span>
                </div>

                <div className="hidden h-7 w-px bg-white/10 sm:block" aria-hidden="true" />

                <div className="font-mono tabular-nums">
                  <div className="text-[11px] text-[#A0A0A0]">{currentDateStr}</div>
                  <div className="text-sm font-semibold text-white">{currentTimeStr}</div>
                </div>

                <div className="hidden h-7 w-px bg-white/10 md:block" aria-hidden="true" />

                <div className="hidden font-mono tabular-nums md:block">
                  <div className="text-[11px] text-[#A0A0A0]">Last Data Received</div>
                  <div className="text-xs font-medium text-[#00FF66]">
                    {latestValidReading ? formatFullTimestamp(latestValidReading.createdAt) : 'Awaiting Data'}
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* Active Page Viewport */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {activePage === 'dashboard' && (
              <DashboardPage
                channel={channel}
                readings={readings}
                latestValidReading={latestValidReading}
                connectionState={connectionState}
                error={error}
                isFetching={isFetching}
                secondsUntilRefresh={secondsUntilRefresh}
                settings={settings}
                onRetry={() => void refetch()}
                onNavigate={handleNavigate}
              />
            )}
            {activePage === 'live' && (
              <LiveMonitoringPage
                channel={channel}
                readings={readings}
                latestValidReading={latestValidReading}
                connectionState={connectionState}
                error={error}
                isFetching={isFetching}
                lastAttemptAt={lastAttemptAt}
                secondsUntilRefresh={secondsUntilRefresh}
                settings={settings}
                onRetry={() => void refetch()}
                onNavigate={handleNavigate}
              />
            )}
            {activePage === 'history' && (
              <HistoricalDataPage
                readings={readings}
                connectionState={connectionState}
                error={error}
                isFetching={isFetching}
                settings={settings}
                onRetry={() => void refetch()}
                onNavigate={handleNavigate}
              />
            )}
            {activePage === 'analytics' && (
              <AnalyticsPage
                readings={readings}
                connectionState={connectionState}
                error={error}
                isFetching={isFetching}
                settings={settings}
                onRetry={() => void refetch()}
                onNavigate={handleNavigate}
              />
            )}
            {activePage === 'settings' && (
              <SettingsPage
                settings={settings}
                channel={channel}
                apiKeyStatus={apiKeyStatus}
                onUpdateSettings={handleUpdateSettings}
                onSaveReadApiKey={saveReadApiKey}
                onClearReadApiKey={clearReadApiKey}
              />
            )}
            {activePage === 'about' && <AboutProjectPage settings={settings} />}
          </main>

          <footer className="border-t border-white/10 px-4 py-4 text-center text-[11px] text-[#A0A0A0] sm:px-6 lg:px-8">
            SMART CITY – Live IoT Monitoring System · ThingSpeak Channel {settings.channelId} · Field 1 Ultrasonic Distance
          </footer>
        </div>
      </div>
    </div>
  );
}
