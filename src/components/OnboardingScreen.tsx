import React, { useState } from 'react';
import { Check, ChevronRight, Lock, Palette, Search } from 'lucide-react';
import { BrowserSettings, ColorPalette, SearchEngineId, ThemeMode } from '../types';
import { SEARCH_ENGINES } from '../utils/browserEngine';
import { ASSETS } from '../data/seedData';

interface OnboardingScreenProps {
  settings: BrowserSettings;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onFinish: () => void;
}

const PALETTES: Array<{ id: ColorPalette; label: string; swatch: string }> = [
  { id: 'cobalt', label: 'Cobalt', swatch: 'bg-[#1d5ce0]' },
  { id: 'teal', label: 'Teal', swatch: 'bg-[#0f766e]' },
  { id: 'forest', label: 'Forest', swatch: 'bg-[#15803d]' },
  { id: 'amber', label: 'Amber', swatch: 'bg-[#b45309]' },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  settings,
  onUpdateSettings,
  onFinish,
}) => {
  const [step, setStep] = useState(0);

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[var(--canvas)] text-[var(--ink)]">
      {/* Editorial media panel */}
      <div className="relative lg:w-5/12 min-h-[220px] lg:min-h-screen overflow-hidden bg-slate-900">
        <img
          src={ASSETS.wallpaperAlpine}
          alt="Alpine highway at dusk"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover absolute inset-0"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20" />
        <div className="relative z-10 h-full flex flex-col justify-between p-8 lg:p-12 text-white">
          <div className="flex items-center gap-3">
            <img
              src={ASSETS.appEmblem}
              alt=""
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-cover border border-white/20"
            />
            <span className="font-display text-lg font-semibold tracking-tight">DriveWeb Pro</span>
          </div>
          <div className="max-w-sm mt-12 lg:mt-0">
            <h1 className="text-2xl lg:text-4xl font-bold leading-tight text-balance mb-3">
              Built for focused mobile browsing and safe driving.
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              Strict certificate validation, tab memory management, offline media controls, and
              approved Android for Cars companion templates.
            </p>
          </div>
        </div>
      </div>

      {/* Stepper configuration panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-lg">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] mb-6 tabular-nums">
            <span>Step {step + 1} of 3</span>
            <span aria-hidden="true">·</span>
            <span>{step === 0 ? 'Search Engine' : step === 1 ? 'Appearance' : 'Privacy Controls'}</span>
          </div>

          {step === 0 && (
            <div className="space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 accent-text text-sm font-medium mb-2">
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>Default search engine</span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight mb-1">Choose how you search</h2>
                <p className="text-sm text-[var(--ink-muted)]">
                  You can switch engines or supply a custom URL template anytime in Settings.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {SEARCH_ENGINES.map((engine) => {
                  const selected = settings.defaultSearchEngine === engine.id;
                  return (
                    <button
                      key={engine.id}
                      type="button"
                      onClick={() => onUpdateSettings({ defaultSearchEngine: engine.id as SearchEngineId })}
                      className={`w-full flex items-center justify-between px-4 py-3.5 min-h-[52px] rounded-xl border text-left transition-colors accent-ring ${
                        selected
                          ? 'accent-border accent-soft-bg'
                          : 'bg-[var(--surface)] border-[var(--border-subtle)] hover:bg-[var(--surface-alt)]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold">{engine.name}</div>
                        <div className="text-xs text-[var(--ink-muted)] font-mono">{engine.domain}</div>
                      </div>
                      {selected && <Check className="w-4 h-4 accent-text shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 accent-text text-sm font-medium mb-2">
                  <Palette className="w-4 h-4" aria-hidden="true" />
                  <span>Material 3 theme</span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight mb-1">Personalize display style</h2>
                <p className="text-sm text-[var(--ink-muted)]">
                  High-contrast daylight and low-glare dusk palettes designed for phone and car comfort.
                </p>
              </div>

              <div>
                <div className="text-sm font-medium mb-2.5">Theme mode</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateSettings({ themeMode: mode })}
                      className={`px-4 py-3 min-h-[44px] rounded-xl border text-sm font-medium capitalize transition-colors accent-ring ${
                        settings.themeMode === mode
                          ? 'accent-border accent-soft-bg'
                          : 'bg-[var(--surface)] border-[var(--border-subtle)] hover:bg-[var(--surface-alt)]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium mb-2.5">Dynamic accent color</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PALETTES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onUpdateSettings({ colorPalette: p.id })}
                      className={`flex items-center gap-2.5 px-3.5 py-3 min-h-[44px] rounded-xl border text-sm font-medium transition-colors accent-ring ${
                        settings.colorPalette === p.id
                          ? 'accent-border accent-soft-bg'
                          : 'bg-[var(--surface)] border-[var(--border-subtle)] hover:bg-[var(--surface-alt)]'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${p.swatch}`} aria-hidden="true" />
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 accent-text text-sm font-medium mb-2">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Privacy & security</span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight mb-1">Confirm security defaults</h2>
                <p className="text-sm text-[var(--ink-muted)]">
                  DriveWeb Pro always refuses invalid SSL certificates and blocks unsafe execution schemes.
                </p>
              </div>
              <div className="space-y-3">
                {[
                  {
                    key: 'trackerBlocking' as const,
                    title: 'Tracker blocking',
                    desc: 'Block known analytics and cross-site ad trackers on navigation.',
                  },
                  {
                    key: 'blockPopups' as const,
                    title: 'Popup blocker',
                    desc: 'Stop pages from opening unsolicited tabs or overlay windows.',
                  },
                  {
                    key: 'contentFiltering' as const,
                    title: 'Content & scheme filtering',
                    desc: 'Reject unsafe javascript:, data:, and file: navigation attempts.',
                  },
                  {
                    key: 'autoSuspendIdleTabs' as const,
                    title: 'Memory-aware tab suspension',
                    desc: 'Suspend idle background tabs to keep browsing responsive.',
                  },
                ].map((item) => {
                  const active = settings[item.key];
                  return (
                    <label
                      key={item.key}
                      className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] cursor-pointer"
                    >
                      <div>
                        <div className="text-sm font-semibold">{item.title}</div>
                        <div className="text-xs text-[var(--ink-muted)] mt-0.5">{item.desc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                        className="mt-1 w-5 h-5 accent-[var(--accent)] shrink-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 mt-8 pt-6 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={step === 0 ? onFinish : () => setStep((s) => s - 1)}
              className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] transition-colors whitespace-nowrap shrink-0 accent-ring"
            >
              {step === 0 ? 'Skip setup' : 'Back'}
            </button>
            <button
              type="button"
              onClick={step < 2 ? () => setStep((s) => s + 1) : onFinish}
              className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 accent-ring"
            >
              <span>{step < 2 ? 'Next' : 'Start Browsing'}</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
