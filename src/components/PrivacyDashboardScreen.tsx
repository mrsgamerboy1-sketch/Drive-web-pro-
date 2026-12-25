import React, { useState } from 'react';
import { Lock, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import {
  BrowserSettings,
  HistoryItem,
  PermissionDecision,
  PrivacyMetrics,
  SitePermissionKey,
  SitePermissionRecord,
} from '../types';

interface PrivacyDashboardScreenProps {
  settings: BrowserSettings;
  history: HistoryItem[];
  privacyMetrics: PrivacyMetrics;
  permissions: SitePermissionRecord[];
  privateTabsCount: number;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onUpdatePermission: (origin: string, key: SitePermissionKey, decision: PermissionDecision) => void;
  onClearData: (options: {
    history: boolean;
    cookies: boolean;
    cache: boolean;
    downloads: boolean;
    privateTabs: boolean;
  }) => void;
  onOpenPrivacyLab: () => void;
}

const PERMISSION_KEYS: Array<{ key: SitePermissionKey; label: string }> = [
  { key: 'camera', label: 'Camera' },
  { key: 'microphone', label: 'Microphone' },
  { key: 'location', label: 'Location' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'storage', label: 'Storage' },
];

export const PrivacyDashboardScreen: React.FC<PrivacyDashboardScreenProps> = ({
  settings,
  history,
  privacyMetrics,
  permissions,
  privateTabsCount,
  onUpdateSettings,
  onUpdatePermission,
  onClearData,
  onOpenPrivacyLab,
}) => {
  const [clearOpts, setClearOpts] = useState({
    history: true,
    cookies: true,
    cache: true,
    downloads: false,
    privateTabs: true,
  });

  const secureVisits = history.filter((h) => h.isSecure).length;
  const httpsPercent = history.length > 0 ? Math.round((secureVisits / history.length) * 100) : 100;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Privacy Dashboard</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Security posture, certificate enforcement, tracker protection, and per-origin permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPrivacyLab}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>Run audit lab</span>
        </button>
      </div>

      {/* Live derived counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--ink-muted)] mb-1">Trackers blocked</div>
          <div className="text-3xl font-bold tabular-nums">{privacyMetrics.totalTrackersBlocked}</div>
          <div className="text-xs text-[var(--ink-muted)] mt-1">
            {settings.trackerBlocking ? 'Shield active' : 'Shield paused'}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--ink-muted)] mb-1">HTTPS visits</div>
          <div className="text-3xl font-bold tabular-nums">{httpsPercent}%</div>
          <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
            {secureVisits} of {history.length} pages
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--ink-muted)] mb-1">SSL errors refused</div>
          <div className="text-3xl font-bold tabular-nums">{privacyMetrics.sslErrorsRefused}</div>
          <div className="text-xs text-[var(--ink-muted)] mt-1">Zero bypasses allowed</div>
        </div>
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5">
          <div className="text-xs text-[var(--ink-muted)] mb-1">Popups blocked</div>
          <div className="text-3xl font-bold tabular-nums">{privacyMetrics.totalPopupsBlocked}</div>
          <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
            {privateTabsCount} private tab{privateTabsCount === 1 ? '' : 's'} open
          </div>
        </div>
      </div>

      {/* Protections + Clear Browsing Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Lock className="w-4 h-4 accent-text" aria-hidden="true" />
            <span>Active WebView protections</span>
          </h2>
          <div className="divide-y divide-[var(--border-subtle)]">
            {[
              {
                key: 'trackerBlocking' as const,
                title: 'Tracker blocking',
                desc: 'Intercept known cross-site ad and telemetry domains.',
              },
              {
                key: 'contentFiltering' as const,
                title: 'Safe scheme filtering',
                desc: 'Block javascript:, vbscript:, file:, and data: execution.',
              },
              {
                key: 'blockPopups' as const,
                title: 'Popup suppression',
                desc: 'Block unsolicited window creation without user gesture.',
              },
              {
                key: 'javaScriptEnabled' as const,
                title: 'JavaScript execution',
                desc: 'Keep enabled for modern sites; disable for strict reading.',
              },
            ].map((item) => (
              <label key={item.key} className="flex items-start justify-between gap-4 py-3.5 cursor-pointer">
                <div>
                  <div className="text-sm font-medium">{item.title}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5">{item.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                  className="mt-1 w-5 h-5 accent-[var(--accent)] shrink-0"
                />
              </label>
            ))}
          </div>
          <div className="pt-2 flex items-start gap-2.5 text-xs text-[var(--ink-muted)]">
            <ShieldAlert className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Unconditional TLS enforcement: <code className="font-mono">handler.cancel()</code> is
              always invoked on certificate validation errors.
            </span>
          </div>
        </section>

        <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>Clear browsing data</span>
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {privacyMetrics.lastClearedAt
              ? `Last cleared ${new Date(privacyMetrics.lastClearedAt).toLocaleString()}`
              : 'No data cleared yet.'}
          </p>
          <div className="space-y-2.5">
            {[
              { key: 'history' as const, label: 'Browsing history' },
              { key: 'cookies' as const, label: 'Cookies and site data' },
              { key: 'cache' as const, label: 'Cached web resources' },
              { key: 'downloads' as const, label: 'Download history list' },
              { key: 'privateTabs' as const, label: 'Close all open private tabs' },
            ].map((row) => (
              <label key={row.key} className="flex items-center gap-3 py-1.5 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={clearOpts[row.key]}
                  onChange={(e) =>
                    setClearOpts((prev) => ({ ...prev, [row.key]: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>{row.label}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onClearData(clearOpts)}
            className="w-full py-3 min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors accent-ring"
          >
            Clear selected data
          </button>
        </section>
      </div>

      {/* Site permissions matrix */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)]">
          <h2 className="text-base font-semibold">Website permissions</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Control camera, microphone, location, notifications, and storage per origin.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-alt)] text-xs text-[var(--ink-muted)]">
                <th className="py-3 px-4 font-medium">Origin</th>
                {PERMISSION_KEYS.map((pk) => (
                  <th key={pk.key} className="py-3 px-3 font-medium">
                    {pk.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {permissions.map((record) => (
                <tr key={record.origin}>
                  <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">{record.origin}</td>
                  {PERMISSION_KEYS.map((pk) => (
                    <td key={pk.key} className="py-2.5 px-3">
                      <select
                        aria-label={`${pk.label} permission for ${record.origin}`}
                        value={record.permissions[pk.key]}
                        onChange={(e) =>
                          onUpdatePermission(
                            record.origin,
                            pk.key,
                            e.target.value as PermissionDecision
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] text-xs outline-none capitalize"
                      >
                        <option value="allow">Allow</option>
                        <option value="ask">Ask</option>
                        <option value="block">Block</option>
                      </select>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
