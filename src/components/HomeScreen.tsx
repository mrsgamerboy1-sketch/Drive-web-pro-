import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Car,
  Clock,
  EyeOff,
  Monitor,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppScreen,
  BookmarkItem,
  BrowserSettings,
  ColorPalette,
  HistoryItem,
  HomeShortcut,
  WallpaperId,
} from '../types';
import { ASSETS } from '../data/seedData';
import { rankFrequentSites, SEARCH_ENGINES } from '../utils/browserEngine';

interface HomeScreenProps {
  settings: BrowserSettings;
  shortcuts: HomeShortcut[];
  bookmarks: BookmarkItem[];
  history: HistoryItem[];
  onNavigate: (urlOrQuery: string) => void;
  onOpenNewPrivateTab: () => void;
  onAddShortcut: (title: string, url: string, accent: ColorPalette) => void;
  onRemoveShortcut: (id: string) => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onSwitchScreen: (screen: AppScreen) => void;
}

const ACCENT_BG: Record<ColorPalette, string> = {
  cobalt: 'bg-blue-600 text-white',
  teal: 'bg-teal-700 text-white',
  forest: 'bg-emerald-700 text-white',
  amber: 'bg-amber-700 text-white',
};

export const HomeScreen: React.FC<HomeScreenProps> = ({
  settings,
  shortcuts,
  bookmarks,
  history,
  onNavigate,
  onOpenNewPrivateTab,
  onAddShortcut,
  onRemoveShortcut,
  onUpdateSettings,
  onSwitchScreen,
}) => {
  const [query, setQuery] = useState('');
  const [showAddShortcut, setShowAddShortcut] = useState(false);
  const [scTitle, setScTitle] = useState('');
  const [scUrl, setScUrl] = useState('');
  const [scAccent, setScAccent] = useState<ColorPalette>('cobalt');
  const [scError, setScError] = useState('');

  const frequentSites = useMemo(() => rankFrequentSites(history, 4), [history]);
  const recentSites = useMemo(
    () =>
      history
        .filter((h) => h.url !== 'driveweb://home')
        .slice(0, 4),
    [history]
  );

  const engineLabel =
    settings.defaultSearchEngine === 'custom'
      ? 'Custom Search'
      : SEARCH_ENGINES.find((e) => e.id === settings.defaultSearchEngine)?.name ?? 'Google';

  const wallpaperSrc =
    settings.wallpaper === 'alpine'
      ? ASSETS.wallpaperAlpine
      : settings.wallpaper === 'coastal'
      ? ASSETS.wallpaperCoastal
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onNavigate(query.trim());
    setQuery('');
  };

  const handleCreateShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scTitle.trim() || !scUrl.trim()) {
      setScError('Enter both a shortcut name and a valid website address.');
      return;
    }
    onAddShortcut(scTitle, scUrl, scAccent);
    setScTitle('');
    setScUrl('');
    setScError('');
    setShowAddShortcut(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Hero wallpaper search card */}
      <section
        className="relative rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface)]"
        aria-label="Homepage search"
      >
        {wallpaperSrc ? (
          <>
            <img
              src={wallpaperSrc}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/55 to-slate-950/75" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface)] to-[var(--surface-alt)]" />
        )}

        <div
          className={`relative z-10 px-6 sm:px-10 py-12 sm:py-16 flex flex-col items-center text-center ${
            wallpaperSrc ? 'text-white' : 'text-[var(--ink)]'
          }`}
        >
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance mb-2">
            DriveWeb Pro
          </h1>
          <p
            className={`text-sm max-w-xl mb-7 ${
              wallpaperSrc ? 'text-slate-200' : 'text-[var(--ink-muted)]'
            }`}
          >
            Fast mobile web engine with strict SSL verification, private tab isolation, and official
            Android Auto companion templates.
          </p>

          <form onSubmit={handleSubmit} className="w-full max-w-2xl">
            <div className="flex items-center gap-2 p-2 rounded-2xl bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-subtle)] shadow-lg">
              <Search className="w-5 h-5 text-[var(--ink-muted)] ml-2 shrink-0" aria-hidden="true" />
              <label htmlFor="home-search-input" className="sr-only">
                Search with {engineLabel} or enter website URL
              </label>
              <input
                id="home-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${engineLabel} or enter URL (try driveweb://docs)`}
                className="flex-1 min-w-0 bg-transparent text-sm sm:text-base py-2 px-1 outline-none placeholder:text-[var(--ink-muted)]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 accent-ring"
              >
                Go
              </button>
            </div>
          </form>

          {/* Wallpaper switcher */}
          <div className="flex items-center gap-2 mt-5 text-xs">
            <span className={wallpaperSrc ? 'text-slate-200' : 'text-[var(--ink-muted)]'}>
              Background:
            </span>
            {(['coastal', 'alpine', 'minimal'] as WallpaperId[]).map((wp) => (
              <button
                key={wp}
                type="button"
                onClick={() => onUpdateSettings({ wallpaper: wp })}
                className={`px-3 py-1.5 min-h-[32px] rounded-lg capitalize font-medium transition-colors whitespace-nowrap shrink-0 accent-ring ${
                  settings.wallpaper === wp
                    ? wallpaperSrc
                      ? 'bg-white text-slate-900'
                      : 'accent-bg text-white'
                    : wallpaperSrc
                    ? 'bg-white/15 text-white hover:bg-white/25'
                    : 'bg-[var(--surface-alt)] text-[var(--ink)] hover:opacity-80'
                }`}
              >
                {wp}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Shortcuts Grid */}
      <section aria-labelledby="shortcuts-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 id="shortcuts-heading" className="text-lg font-semibold tracking-tight">
            Shortcuts
          </h2>
          <button
            type="button"
            onClick={() => setShowAddShortcut(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium transition-colors whitespace-nowrap shrink-0 accent-ring"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add shortcut</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {shortcuts.map((sc) => (
            <div
              key={sc.id}
              className="group relative flex flex-col items-center p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] transition-colors"
            >
              <button
                type="button"
                onClick={() =>
                  sc.url === 'driveweb://youtube'
                    ? onSwitchScreen('rear_stereo')
                    : onNavigate(sc.url)
                }
                className="flex flex-col items-center w-full text-center accent-ring rounded-xl"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center font-display font-bold text-sm mb-2.5 ${ACCENT_BG[sc.accent]}`}
                >
                  {sc.monogram}
                </div>
                <span className="text-sm font-medium truncate w-full">{sc.title}</span>
              </button>
              <button
                type="button"
                onClick={() => onRemoveShortcut(sc.id)}
                aria-label={`Remove shortcut ${sc.title}`}
                className="absolute top-1.5 right-1.5 p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-red-600 opacity-45 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity accent-ring"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Settings strip */}
      <section aria-labelledby="quick-settings-heading">
        <h2 id="quick-settings-heading" className="text-lg font-semibold tracking-tight mb-4">
          Quick controls
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                defaultViewMode: settings.defaultViewMode === 'mobile' ? 'desktop' : 'mobile',
              })
            }
            className="flex items-center gap-3 p-4 min-h-[64px] rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-left transition-colors accent-ring"
          >
            {settings.defaultViewMode === 'desktop' ? (
              <Monitor className="w-5 h-5 accent-text shrink-0" aria-hidden="true" />
            ) : (
              <Smartphone className="w-5 h-5 accent-text shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">View mode</div>
              <div className="text-xs text-[var(--ink-muted)] capitalize">
                {settings.defaultViewMode} layout
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ trackerBlocking: !settings.trackerBlocking })}
            className="flex items-center gap-3 p-4 min-h-[64px] rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-left transition-colors accent-ring"
          >
            <ShieldCheck
              className={`w-5 h-5 shrink-0 ${
                settings.trackerBlocking ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--ink-muted)]'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">Tracker shield</div>
              <div className="text-xs text-[var(--ink-muted)]">
                {settings.trackerBlocking ? 'Blocking enabled' : 'Paused'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenNewPrivateTab}
            className="flex items-center gap-3 p-4 min-h-[64px] rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-left transition-colors accent-ring"
          >
            <EyeOff className="w-5 h-5 accent-text shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">Private tab</div>
              <div className="text-xs text-[var(--ink-muted)]">No saved history</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSwitchScreen('auto')}
            className="flex items-center gap-3 p-4 min-h-[64px] rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-left transition-colors accent-ring"
          >
            <Car className="w-5 h-5 accent-text shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">Android Auto</div>
              <div className="text-xs text-[var(--ink-muted)]">Car template preview</div>
            </div>
          </button>
        </div>
      </section>

      {/* Two-column Frequent/Recent & Bookmarks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          aria-labelledby="frequent-heading"
          className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 id="frequent-heading" className="text-base font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>Frequently visited & recent</span>
            </h2>
            <button
              type="button"
              onClick={() => onSwitchScreen('history')}
              className="text-xs font-medium accent-text hover:underline whitespace-nowrap shrink-0 accent-ring"
            >
              View history
            </button>
          </div>
          {frequentSites.length === 0 && recentSites.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)] py-6 text-center">
              Visited pages from standard tabs will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {(frequentSites.length > 0 ? frequentSites : recentSites.map((r) => ({ url: r.url, hostname: r.url, title: r.title, visits: 1 }))).map((site) => (
                <li key={site.url}>
                  <button
                    type="button"
                    onClick={() => onNavigate(site.url)}
                    className="w-full flex items-center justify-between gap-4 py-3 min-h-[48px] text-left hover:bg-[var(--surface-alt)] -mx-2 px-2 rounded-xl transition-colors accent-ring"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{site.title}</div>
                      <div className="text-xs text-[var(--ink-muted)] font-mono truncate">{site.url}</div>
                    </div>
                    <span className="text-xs text-[var(--ink-muted)] tabular-nums shrink-0">
                      {site.visits} {site.visits === 1 ? 'visit' : 'visits'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="home-bookmarks-heading"
          className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-5"
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 id="home-bookmarks-heading" className="text-base font-semibold flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>Pinned bookmarks</span>
            </h2>
            <button
              type="button"
              onClick={() => onSwitchScreen('bookmarks')}
              className="text-xs font-medium accent-text hover:underline whitespace-nowrap shrink-0 accent-ring"
            >
              Manage all
            </button>
          </div>
          {bookmarks.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)] py-6 text-center">
              No bookmarks saved yet. Tap the star icon inside the browser bar.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {bookmarks.slice(0, 4).map((bm) => (
                <li key={bm.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(bm.url)}
                    className="w-full flex items-center justify-between gap-4 py-3 min-h-[48px] text-left hover:bg-[var(--surface-alt)] -mx-2 px-2 rounded-xl transition-colors accent-ring"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{bm.title}</div>
                      <div className="text-xs text-[var(--ink-muted)] font-mono truncate">{bm.url}</div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Add Shortcut modal */}
      {showAddShortcut && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-shortcut-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 id="add-shortcut-title" className="text-lg font-semibold">
                Add homepage shortcut
              </h3>
              <button
                type="button"
                onClick={() => setShowAddShortcut(false)}
                aria-label="Close add shortcut dialog"
                className="p-2 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-alt)] accent-ring"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCreateShortcut} className="space-y-4">
              <div>
                <label htmlFor="sc-title" className="block text-sm font-medium mb-1">
                  Name
                </label>
                <input
                  id="sc-title"
                  type="text"
                  value={scTitle}
                  onChange={(e) => setScTitle(e.target.value)}
                  placeholder="Android Developers"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="sc-url" className="block text-sm font-medium mb-1">
                  Website URL
                </label>
                <input
                  id="sc-url"
                  type="text"
                  value={scUrl}
                  onChange={(e) => setScUrl(e.target.value)}
                  placeholder="https://developer.android.com"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm font-mono outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <span className="block text-sm font-medium mb-2">Accent color</span>
                <div className="grid grid-cols-4 gap-2">
                  {(['cobalt', 'teal', 'forest', 'amber'] as ColorPalette[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setScAccent(c)}
                      className={`py-2 min-h-[38px] rounded-lg border text-xs font-medium capitalize accent-ring ${
                        scAccent === c
                          ? 'accent-border accent-soft-bg'
                          : 'border-[var(--border-subtle)] bg-[var(--canvas)]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              {scError && <p className="text-xs text-red-600 dark:text-red-400">{scError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddShortcut(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-alt)] accent-ring"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium accent-ring"
                >
                  Save shortcut
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
