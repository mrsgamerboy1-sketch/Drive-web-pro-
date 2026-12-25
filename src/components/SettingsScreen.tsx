import React from 'react';
import {
  BrowserSettings,
  BrowserViewMode,
  ColorPalette,
  CookiePolicy,
  DownloadBehavior,
  HistoryRetentionDays,
  SearchEngineId,
  StartupBehavior,
  ThemeMode,
} from '../types';
import { SEARCH_ENGINES } from '../utils/browserEngine';

interface SettingsScreenProps {
  settings: BrowserSettings;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onReplayOnboarding: () => void;
}

const PALETTES: Array<{ id: ColorPalette; label: string; dot: string }> = [
  { id: 'cobalt', label: 'Cobalt', dot: 'bg-[#1d5ce0]' },
  { id: 'teal', label: 'Teal', dot: 'bg-[#0f766e]' },
  { id: 'forest', label: 'Forest', dot: 'bg-[#15803d]' },
  { id: 'amber', label: 'Amber', dot: 'bg-[#b45309]' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onReplayOnboarding,
}) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Preferences are persisted locally (mirroring Jetpack DataStore Preferences).
          </p>
        </div>
        <button
          type="button"
          onClick={onReplayOnboarding}
          className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
        >
          Replay onboarding
        </button>
      </header>

      {/* Search & Startup */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 space-y-5">
        <h2 className="text-base font-semibold">Search & startup</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-search-engine" className="block text-sm font-medium mb-1.5">
              Default search engine
            </label>
            <select
              id="set-search-engine"
              value={settings.defaultSearchEngine}
              onChange={(e) =>
                onUpdateSettings({ defaultSearchEngine: e.target.value as SearchEngineId })
              }
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none"
            >
              {SEARCH_ENGINES.map((eng) => (
                <option key={eng.id} value={eng.id}>
                  {eng.name}
                </option>
              ))}
              <option value="custom">Custom URL template</option>
            </select>
          </div>

          <div>
            <label htmlFor="set-startup" className="block text-sm font-medium mb-1.5">
              Startup behavior
            </label>
            <select
              id="set-startup"
              value={settings.startupBehavior}
              onChange={(e) =>
                onUpdateSettings({ startupBehavior: e.target.value as StartupBehavior })
              }
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none"
            >
              <option value="homepage">Open homepage</option>
              <option value="restore">Restore previous session</option>
              <option value="blank">Open blank tab</option>
            </select>
          </div>
        </div>

        {settings.defaultSearchEngine === 'custom' && (
          <div>
            <label htmlFor="set-custom-search" className="block text-sm font-medium mb-1.5">
              Custom search template (use %s for query)
            </label>
            <input
              id="set-custom-search"
              type="text"
              value={settings.customSearchTemplate}
              onChange={(e) => onUpdateSettings({ customSearchTemplate: e.target.value })}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm font-mono outline-none"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-homepage" className="block text-sm font-medium mb-1.5">
              Homepage address
            </label>
            <input
              id="set-homepage"
              type="text"
              value={settings.homepageUrl}
              onChange={(e) => onUpdateSettings({ homepageUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm font-mono outline-none"
            />
          </div>
          <div>
            <label htmlFor="set-view-mode" className="block text-sm font-medium mb-1.5">
              Default browser mode
            </label>
            <select
              id="set-view-mode"
              value={settings.defaultViewMode}
              onChange={(e) =>
                onUpdateSettings({ defaultViewMode: e.target.value as BrowserViewMode })
              }
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none"
            >
              <option value="mobile">Mobile</option>
              <option value="desktop">Desktop</option>
            </select>
          </div>
        </div>
      </section>

      {/* Appearance & Accessibility */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 space-y-5">
        <h2 className="text-base font-semibold">Appearance & text scaling</h2>
        <div>
          <div className="text-sm font-medium mb-2">Theme mode</div>
          <div className="grid grid-cols-3 gap-2">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ themeMode: mode })}
                className={`py-2.5 min-h-[44px] rounded-xl border text-sm font-medium capitalize transition-colors accent-ring ${
                  settings.themeMode === mode
                    ? 'accent-border accent-soft-bg'
                    : 'bg-[var(--canvas)] border-[var(--border-subtle)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium mb-2">Dynamic color palette</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onUpdateSettings({ colorPalette: p.id })}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-sm font-medium transition-colors accent-ring ${
                  settings.colorPalette === p.id
                    ? 'accent-border accent-soft-bg'
                    : 'bg-[var(--canvas)] border-[var(--border-subtle)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${p.dot}`} aria-hidden="true" />
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="set-text-size" className="text-sm font-medium">
              Text size
            </label>
            <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
              {settings.textSizePercent}%
            </span>
          </div>
          <input
            id="set-text-size"
            type="range"
            min={85}
            max={130}
            step={5}
            value={settings.textSizePercent}
            onChange={(e) => onUpdateSettings({ textSizePercent: Number(e.target.value) })}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>
      </section>

      {/* Engine, Privacy & Downloads */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 space-y-5">
        <h2 className="text-base font-semibold">Engine, privacy & downloads</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-cookies" className="block text-sm font-medium mb-1.5">
              Cookie policy
            </label>
            <select
              id="set-cookies"
              value={settings.cookiePolicy}
              onChange={(e) => onUpdateSettings({ cookiePolicy: e.target.value as CookiePolicy })}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none"
            >
              <option value="allow_all">Allow all cookies</option>
              <option value="block_third_party">Block third-party cookies</option>
              <option value="block_all">Block all cookies</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-retention" className="block text-sm font-medium mb-1.5">
              History retention
            </label>
            <select
              id="set-retention"
              value={settings.historyRetentionDays}
              onChange={(e) =>
                onUpdateSettings({
                  historyRetentionDays: Number(e.target.value) as HistoryRetentionDays,
                })
              }
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none"
            >
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
              <option value={3650}>Forever</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-downloads-dir" className="block text-sm font-medium mb-1.5">
              Downloads directory (scoped storage)
            </label>
            <input
              id="set-downloads-dir"
              type="text"
              value={settings.downloadsDirectory}
              onChange={(e) => onUpdateSettings({ downloadsDirectory: e.target.value })}
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm font-mono outline-none"
            />
          </div>
          <div>
            <label htmlFor="set-download-behavior" className="block text-sm font-medium mb-1.5">
              Default download behavior
            </label>
            <select
              id="set-download-behavior"
              value={settings.downloadBehavior}
              onChange={(e) =>
                onUpdateSettings({ downloadBehavior: e.target.value as DownloadBehavior })
              }
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none"
            >
              <option value="ask">Ask before downloading</option>
              <option value="auto">Start supported downloads immediately</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] pt-2">
          {[
            { key: 'javaScriptEnabled' as const, label: 'Enable JavaScript in WebView' },
            { key: 'blockPopups' as const, label: 'Block popup windows' },
            { key: 'trackerBlocking' as const, label: 'Enable tracker blocking' },
            { key: 'contentFiltering' as const, label: 'Filter unsafe schemes and mixed content' },
            { key: 'autoSuspendIdleTabs' as const, label: 'Automatically suspend idle background tabs' },
          ].map((toggle) => (
            <label key={toggle.key} className="flex items-center justify-between gap-4 py-3.5 cursor-pointer text-sm">
              <span>{toggle.label}</span>
              <input
                type="checkbox"
                checked={settings[toggle.key]}
                onChange={(e) => onUpdateSettings({ [toggle.key]: e.target.checked })}
                className="w-5 h-5 accent-[var(--accent)] shrink-0"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
};
