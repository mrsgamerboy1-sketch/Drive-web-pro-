import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Download,
  ExternalLink,
  EyeOff,
  Globe,
  Home,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Smartphone,
  Tv,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BrowserSettings, BrowserTab, MediaViewportMode } from '../types';
import { ASSETS, BUILT_IN_ARTICLES } from '../data/seedData';
import {
  classifyNavigationInput,
  extractSearchQueryFromUrl,
  formatDuration,
  isYouTubeDomain,
  parseYouTubeVideoId,
} from '../utils/browserEngine';
import { DRIVE_AUDIO_TRACKS, getAmbientTrackUrl } from '../utils/audioSynth';
import { ParkedYouTubePlayer } from './ParkedYouTubePlayer';

interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

interface ReaderPageData {
  url: string;
  finalUrl: string;
  xFrameBlocked: boolean;
  contentType: string;
  title: string;
  description: string;
  siteName: string;
  paragraphs: string[];
  links: Array<{ title: string; url: string }>;
}

function isSafeHttpLink(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface BrowserScreenProps {
  tab: BrowserTab;
  tabsCount: number;
  settings: BrowserSettings;
  isBookmarked: boolean;
  onNavigate: (urlOrQuery: string) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onToggleBookmark: () => void;
  onOpenTabs: () => void;
  onOpenHome: () => void;
  onUpdateTab: (patch: Partial<BrowserTab>) => void;
  onRecordPopupBlocked: () => void;
  onTriggerSampleDownload: (kind: 'txt' | 'json' | 'wav' | 'zip') => void;
  onOpenAndroidAuto: () => void;
}

export const BrowserScreen: React.FC<BrowserScreenProps> = ({
  tab,
  tabsCount,
  settings,
  isBookmarked,
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onToggleBookmark,
  onOpenTabs,
  onOpenHome,
  onUpdateTab,
  onRecordPopupBlocked,
  onTriggerSampleDownload,
  onOpenAndroidAuto,
}) => {
  const [addressInput, setAddressInput] = useState(tab.url);
  const [isAddressFocused, setIsAddressFocused] = useState(false);
  const [viewportMode, setViewportMode] = useState<MediaViewportMode>(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      return 'desktop';
    }
    return tab.viewMode === 'desktop' ? 'desktop' : 'phone';
  });
  const [showExternalInfo, setShowExternalInfo] = useState(false);
  const [showSecurityCard, setShowSecurityCard] = useState(false);
  const [externalViewMode, setExternalViewMode] = useState<'reader' | 'frame'>('reader');

  const [searchResults, setSearchResults] = useState<WebSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [readerData, setReaderData] = useState<ReaderPageData | null>(null);
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerError, setReaderError] = useState<string | null>(null);

  // Media player state for driveweb://media
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaContainerRef = useRef<HTMLDivElement | null>(null);
  const [trackIdx, setTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DRIVE_AUDIO_TRACKS[0].durationSec);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const currentTrack = DRIVE_AUDIO_TRACKS[trackIdx];
  const audioUrl = useMemo(() => getAmbientTrackUrl(currentTrack), [currentTrack]);

  useEffect(() => {
    if (!isAddressFocused) setAddressInput(tab.url);
  }, [tab.url, isAddressFocused]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) return;
    setViewportMode(tab.viewMode === 'desktop' ? 'desktop' : 'phone');
  }, [tab.viewMode]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
    audio.playbackRate = playbackRate;
  }, [volume, muted, playbackRate]);

  // Integrate browser Media Session API for real media controls
  useEffect(() => {
    if (tab.url !== 'driveweb://media' || !('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album,
      artwork: [{ src: ASSETS.mediaCover, sizes: '512x512', type: 'image/jpeg' }],
    });
    navigator.mediaSession.setActionHandler('play', () => {
      audioRef.current?.play().catch(() => {});
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      audioRef.current?.pause();
    });
    navigator.mediaSession.setActionHandler('previoustrack', () => {
      setTrackIdx((i) => (i - 1 + DRIVE_AUDIO_TRACKS.length) % DRIVE_AUDIO_TRACKS.length);
    });
    navigator.mediaSession.setActionHandler('nexttrack', () => {
      setTrackIdx((i) => (i + 1) % DRIVE_AUDIO_TRACKS.length);
    });
    return () => {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.setActionHandler('previoustrack', null);
      navigator.mediaSession.setActionHandler('nexttrack', null);
    };
  }, [tab.url, currentTrack]);

  const classification = useMemo(
    () => classifyNavigationInput(tab.url, settings.defaultSearchEngine, settings.customSearchTemplate),
    [tab.url, settings.defaultSearchEngine, settings.customSearchTemplate]
  );

  const activeSearchQuery = useMemo(() => extractSearchQueryFromUrl(tab.url), [tab.url]);
  const isYouTubeView = useMemo(
    () =>
      tab.url === 'driveweb://youtube' ||
      isYouTubeDomain(tab.url) ||
      Boolean(parseYouTubeVideoId(tab.url)),
    [tab.url]
  );

  // Fetch live web search results when navigating to a search engine query URL
  useEffect(() => {
    if (!activeSearchQuery || isYouTubeView) {
      setSearchResults([]);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }
    const controller = new AbortController();
    setSearchLoading(true);
    setSearchError(null);

    fetch(`/api/search?mode=web&q=${encodeURIComponent(activeSearchQuery)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as { results?: WebSearchResult[]; error?: string };
        if (!res.ok) throw new Error(data.error || 'Search request failed.');
        setSearchResults((data.results ?? []).filter((r) => isSafeHttpLink(r.url)));
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setSearchResults([]);
        setSearchError(err instanceof Error ? err.message : 'Unable to fetch search results.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearchLoading(false);
      });

    return () => controller.abort();
  }, [activeSearchQuery, isYouTubeView]);

  // Fetch SSRF-safe reader view for regular external HTTP(S) pages
  useEffect(() => {
    const isHttp = tab.url.startsWith('http://') || tab.url.startsWith('https://');
    if (!isHttp || activeSearchQuery || isYouTubeView) {
      setReaderData(null);
      setReaderError(null);
      setReaderLoading(false);
      return;
    }
    setExternalViewMode('reader');
    const controller = new AbortController();
    setReaderLoading(true);
    setReaderError(null);

    fetch(`/api/fetch-page?url=${encodeURIComponent(tab.url)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as ReaderPageData & { error?: string };
        if (!res.ok) throw new Error(data.error || 'Could not load this page.');
        setReaderData({
          ...data,
          links: (data.links ?? []).filter((l) => isSafeHttpLink(l.url)),
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setReaderData(null);
        setReaderError(err instanceof Error ? err.message : 'Could not fetch page preview.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setReaderLoading(false);
      });

    return () => controller.abort();
  }, [tab.url, activeSearchQuery, isYouTubeView]);

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAddressFocused(false);
    setShowExternalInfo(false);
    onNavigate(addressInput);
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setMediaError(null);
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        setMediaError('Audio playback could not start in this browser context.');
      });
    }
  };

  const toggleFullscreen = async () => {
    const el = mediaContainerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const canGoBack = tab.historyIndex > 0;
  const canGoForward = tab.historyIndex < tab.historyStack.length - 1;
  const isExternalHttp = tab.url.startsWith('http://') || tab.url.startsWith('https://');

  const scaleFactor = ((tab.zoom || 100) / 100) * (settings.textSizePercent / 100);

  const securityIcon = () => {
    if (classification.securityLevel === 'ssl_error' || classification.securityLevel === 'invalid') {
      return <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />;
    }
    if (classification.securityLevel === 'insecure') {
      return <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
    }
    if (classification.securityLevel === 'internal') {
      return <ShieldCheck className="w-4 h-4 accent-text" aria-hidden="true" />;
    }
    return <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
  };

  const renderBuiltInPage = () => {
    if (tab.url === 'driveweb://ssl-error') {
      return (
        <div className="max-w-2xl mx-auto px-6 py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 flex items-center justify-center mx-auto mb-6">
            <ShieldAlert className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
            Your connection is not private
          </h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed mb-6">
            DriveWeb Pro refused to load this page because its TLS certificate could not be
            verified. Following strict Android WebView security practices,{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-alt)]">
              onReceivedSslError
            </code>{' '}
            always calls <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-alt)]">handler.cancel()</code> and never provides a bypass button.
          </p>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 text-left text-xs font-mono space-y-1.5 mb-8">
            <div>Error code: ERR_CERT_AUTHORITY_INVALID</div>
            <div>Policy: Strict CA trust anchor verification</div>
            <div>Cleartext fallback: Disabled</div>
          </div>
          <button
            type="button"
            onClick={onOpenHome}
            className="px-6 py-3 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium accent-ring"
          >
            Back to safety
          </button>
        </div>
      );
    }

    if (tab.url === 'driveweb://blocked') {
      return (
        <div className="max-w-2xl mx-auto px-6 py-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-3">Unsafe URL scheme blocked</h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed mb-8">
            Inline execution schemes such as <code className="font-mono">javascript:</code>,{' '}
            <code className="font-mono">data:</code>, <code className="font-mono">file:</code>, and{' '}
            <code className="font-mono">content:</code> are disabled in the DriveWeb Pro navigation
            engine to protect local app data and prevent script injection.
          </p>
          <button
            type="button"
            onClick={onOpenHome}
            className="px-6 py-3 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium accent-ring"
          >
            Return home
          </button>
        </div>
      );
    }

    if (tab.url === 'driveweb://media') {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div
            ref={mediaContainerRef}
            className={`rounded-3xl border border-[var(--border-subtle)] bg-slate-950 text-white overflow-hidden ${
              isFullscreen ? 'flex flex-col justify-center p-6 sm:p-10 min-h-[460px]' : ''
            }`}
          >
            <div
              className={`grid grid-cols-1 ${
                viewportMode === 'phone' ? '' : 'md:grid-cols-12'
              } items-stretch`}
            >
              <div
                className={`${
                  viewportMode === 'phone' ? 'h-56' : 'md:col-span-5 min-h-[240px]'
                } relative bg-slate-900`}
              >
                <img
                  src={ASSETS.mediaCover}
                  alt="DriveWeb Acoustic Radio artwork"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover md:absolute md:inset-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
              </div>

              <div
                className={`${
                  viewportMode === 'phone' ? '' : 'md:col-span-7'
                } p-6 sm:p-8 flex flex-col justify-between gap-6`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-400 mb-1">
                      HTML5 Audio & Media Session · {currentTrack.album}
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">{currentTrack.title}</h1>
                    <p className="text-sm text-slate-300 mt-1">{currentTrack.artist}</p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen media player' : 'Enter fullscreen media player'}
                    className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white accent-ring"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Progress scrub */}
                <div className="space-y-2">
                  <label htmlFor="media-seek" className="sr-only">
                    Playback position
                  </label>
                  <input
                    id="media-seek"
                    type="range"
                    min={0}
                    max={duration || currentTrack.durationSec}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCurrentTime(val);
                      if (audioRef.current) audioRef.current.currentTime = val;
                    }}
                    className="w-full accent-[var(--accent)] cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                    <span>{formatDuration(currentTime)}</span>
                    <span>{formatDuration(duration || currentTrack.durationSec)}</span>
                  </div>
                </div>

                {/* Transport controls */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTrackIdx((i) => (i - 1 + DRIVE_AUDIO_TRACKS.length) % DRIVE_AUDIO_TRACKS.length);
                        setCurrentTime(0);
                      }}
                      aria-label="Previous audio track"
                      className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 accent-ring"
                    >
                      <SkipBack className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                      className="w-12 h-12 flex items-center justify-center rounded-full accent-bg text-white accent-ring"
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTrackIdx((i) => (i + 1) % DRIVE_AUDIO_TRACKS.length);
                        setCurrentTime(0);
                      }}
                      aria-label="Next audio track"
                      className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 accent-ring"
                    >
                      <SkipForward className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                      className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 accent-ring"
                    >
                      {muted || volume === 0 ? (
                        <VolumeX className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                    <label htmlFor="media-volume" className="sr-only">
                      Volume
                    </label>
                    <input
                      id="media-volume"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        setMuted(false);
                        setVolume(Number(e.target.value));
                      }}
                      className="w-20 accent-white cursor-pointer"
                    />
                    <select
                      aria-label="Playback speed"
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(Number(e.target.value))}
                      className="bg-white/10 text-white text-xs rounded-lg px-2 py-2 outline-none"
                    >
                      <option value={0.75} className="text-slate-900">0.75x</option>
                      <option value={1} className="text-slate-900">1.0x</option>
                      <option value={1.25} className="text-slate-900">1.25x</option>
                      <option value={1.5} className="text-slate-900">1.5x</option>
                    </select>
                  </div>
                </div>

                {mediaError && <p className="text-xs text-amber-300">{mediaError}</p>}

                <audio
                  ref={audioRef}
                  src={audioUrl}
                  onPlay={() => {
                    setIsPlaying(true);
                    onUpdateTab({ hasMediaPlaying: true });
                  }}
                  onPause={() => {
                    setIsPlaying(false);
                    onUpdateTab({ hasMediaPlaying: false });
                  }}
                  onEnded={() => {
                    setTrackIdx((i) => (i + 1) % DRIVE_AUDIO_TRACKS.length);
                    setCurrentTime(0);
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onLoadedMetadata={(e) => {
                    if (Number.isFinite(e.currentTarget.duration)) {
                      setDuration(e.currentTarget.duration);
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {/* Playlist & DRM Notice */}
          <div
            className={`grid grid-cols-1 ${
              viewportMode === 'phone' ? '' : 'md:grid-cols-2'
            } gap-4`}
          >
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
              <h2 className="text-base font-semibold mb-3">Acoustic tracks (offline WAV)</h2>
              <ul className="divide-y divide-[var(--border-subtle)]">
                {DRIVE_AUDIO_TRACKS.map((tr, i) => (
                  <li key={tr.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setTrackIdx(i);
                        setCurrentTime(0);
                        setTimeout(() => audioRef.current?.play().catch(() => {}), 80);
                      }}
                      className={`w-full flex items-center justify-between py-3 px-2 -mx-2 rounded-xl text-left transition-colors ${
                        i === trackIdx ? 'accent-soft-bg font-medium' : 'hover:bg-[var(--surface-alt)]'
                      }`}
                    >
                      <span className="text-sm">{tr.title}</span>
                      <span className="text-xs text-[var(--ink-muted)] tabular-nums font-mono">
                        {formatDuration(tr.durationSec)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold mb-2">Media compatibility & DRM notice</h2>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                  DriveWeb Pro supports standard HTML5 audio/video playback, fullscreen controls,
                  and Android Media Session / Picture-in-Picture hooks. Protected streaming
                  services remain governed by their own DRM, copyright, and authentication rules.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onTriggerSampleDownload('wav')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-sm font-medium"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download WAV</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAndroidAuto}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl accent-bg text-white text-sm font-medium"
                >
                  <span>Preview on Android Auto</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (tab.url === 'driveweb://docs') {
      return (
        <article className="max-w-3xl mx-auto px-6 py-10 space-y-8">
          <header className="space-y-2 pb-6 border-b border-[var(--border-subtle)]">
            <div className="text-xs text-[var(--ink-muted)]">
              Engineering Documentation · Android for Cars · API Level 1+
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-balance">
              DriveWeb Pro Architecture & Android Auto Compatibility
            </h1>
            <p className="text-base text-[var(--ink-muted)] leading-relaxed">
              How DriveWeb Pro delivers full mobile WebView browsing on handsets while respecting
              Google’s distraction-optimization rules on connected car displays.
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">1. Clean Architecture + MVVM Layers</h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Every mobile subsystem lives under explicit Kotlin packages: Room entities and DAOs in{' '}
              <code className="font-mono text-xs">data/database</code>, Jetpack DataStore
              preferences in <code className="font-mono text-xs">data/preferences</code>, hardened
              WebView controllers in <code className="font-mono text-xs">browser/webview</code>, and
              unidirectional Compose UI ViewModels under{' '}
              <code className="font-mono text-xs">presentation/</code>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">2. Approved Car Screen Boundaries</h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Android Auto does not permit arbitrary WebView browsing or unrestricted video playback
              on the dashboard. Instead, DriveWeb Pro implements <code className="font-mono text-xs">CarAppService</code> with
              officially supported templates (List, Pane, Grid, Message, and Media playback controls)
              and hands complex web tasks back to the phone.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={onOpenAndroidAuto}
                className="px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium"
              >
                Open Android Auto Simulator
              </button>
              <button
                type="button"
                onClick={() => onNavigate('driveweb://privacy-test')}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium"
              >
                Run Privacy Audit Lab
              </button>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">3. Hardened WebView Defaults</h2>
            <ul className="space-y-2 text-sm text-[var(--ink-muted)] list-disc pl-5">
              <li>Never bypass TLS errors: <code className="font-mono text-xs">SslErrorHandler.cancel()</code> is enforced unconditionally.</li>
              <li>File access, universal file URL access, and unrestricted JavaScript bridges are disabled.</li>
              <li>Safe Browsing API is enabled on Android 8.0+ (API 26+) via AndroidX WebKit.</li>
              <li>External intent schemes (<code className="font-mono text-xs">mailto:</code>, <code className="font-mono text-xs">tel:</code>, <code className="font-mono text-xs">geo:</code>) prompt for confirmation.</li>
            </ul>
          </section>
        </article>
      );
    }

    if (tab.url === 'driveweb://news') {
      return (
        <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
          <header className="pb-6 border-b border-[var(--border-subtle)]">
            <div className="text-xs text-[var(--ink-muted)] mb-1">Built-in Reader · Tracker Shield Active</div>
            <h1 className="text-3xl font-bold tracking-tight">Mobility & Tech Digest</h1>
          </header>
          <div className="space-y-6">
            {BUILT_IN_ARTICLES.map((art) => (
              <article
                key={art.id}
                className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] space-y-2.5"
              >
                <div className="text-xs text-[var(--ink-muted)]">
                  {art.category} · {art.date} · {art.readTime}
                </div>
                <h2 className="text-xl font-semibold leading-snug">{art.title}</h2>
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{art.excerpt}</p>
              </article>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={onRecordPopupBlocked}
              className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium"
            >
              Test popup blocker
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mailto:engineering@driveweb.example')}
              className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium"
            >
              Test mailto: intent guard
            </button>
          </div>
        </div>
      );
    }

    if (tab.url === 'driveweb://privacy-test') {
      return (
        <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
          <header className="pb-5 border-b border-[var(--border-subtle)]">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Privacy Audit Lab</h1>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              Verify how DriveWeb Pro responds to trackers, popups, unsafe schemes, and invalid TLS certificates.
            </p>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
              <div className="text-xs text-[var(--ink-muted)] mb-1">Trackers blocked on this page</div>
              <div className="text-3xl font-bold tabular-nums">{tab.blockedTrackersOnPage}</div>
              <div className="text-xs text-[var(--ink-muted)] mt-1">
                Shield status: {settings.trackerBlocking ? 'Enabled' : 'Disabled'}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
              <div className="text-xs text-[var(--ink-muted)] mb-1">Popups blocked on this tab</div>
              <div className="text-3xl font-bold tabular-nums">{tab.popupAttemptsBlocked}</div>
              <div className="text-xs text-[var(--ink-muted)] mt-1">
                Policy: {settings.blockPopups ? 'Strict blocking' : 'Allow prompts'}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] divide-y divide-[var(--border-subtle)]">
            {[
              {
                title: 'SSL certificate error refusal',
                desc: 'Verifies SslErrorHandler.cancel() blocks untrusted certificates with no bypass.',
                cta: 'Trigger SSL error',
                onClick: () => onNavigate('driveweb://ssl-error'),
              },
              {
                title: 'Unsafe javascript: scheme filter',
                desc: 'Confirms inline script execution URLs are intercepted and refused.',
                cta: 'Test unsafe scheme',
                onClick: () => onNavigate('javascript:alert(1)'),
              },
              {
                title: 'External intent confirmation (tel:)',
                desc: 'Confirms safe Android schemes ask the user before handing off.',
                cta: 'Test tel: intent',
                onClick: () => onNavigate('tel:+15550199'),
              },
              {
                title: 'Unsolicited popup guard',
                desc: 'Simulates a third-party script calling window.open() without user intent.',
                cta: 'Trigger popup',
                onClick: onRecordPopupBlocked,
              },
            ].map((row) => (
              <div key={row.title} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{row.title}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5">{row.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={row.onClick}
                  className="px-4 py-2 min-h-[40px] rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-xs font-medium whitespace-nowrap shrink-0 accent-ring"
                >
                  {row.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (tab.url === 'driveweb://downloads-lab') {
      return (
        <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
          <header className="pb-5 border-b border-[var(--border-subtle)]">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Sample File Downloads</h1>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              Test the Download Manager with real generated files, MIME detection, progress tracking, and scoped storage metadata.
            </p>
          </header>

          <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
            {[
              {
                kind: 'zip' as const,
                title: 'DriveWebPro-AndroidStudio-Project.zip',
                meta: 'application/zip · Complete Kotlin, Compose, Room, DataStore & CarAppService project',
              },
              {
                kind: 'txt' as const,
                title: 'driveweb-security-checklist.txt',
                meta: 'text/plain · Android WebView hardening guidelines',
              },
              {
                kind: 'json' as const,
                title: 'car-app-compliance-matrix.json',
                meta: 'application/json · Approved templates vs restricted browser capabilities',
              },
              {
                kind: 'wav' as const,
                title: 'coastal-morning-drive.wav',
                meta: 'audio/wav · Synthesized ambient driving audio stream',
              },
            ].map((item) => (
              <div key={item.kind} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold font-mono truncate">{item.title}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5">{item.meta}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onTriggerSampleDownload(item.kind)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl accent-bg text-white text-xs font-medium whitespace-nowrap shrink-0 accent-ring"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (isYouTubeView) {
      const initialYt = tab.url === 'driveweb://youtube' ? '' : tab.url;
      return <ParkedYouTubePlayer initialInput={initialYt} />;
    }

    if (activeSearchQuery) {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Live web search</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight break-words">
                {activeSearchQuery}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('driveweb://youtube')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl accent-bg text-white text-xs font-medium whitespace-nowrap"
              >
                <Tv className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Watch on YouTube</span>
              </button>
              <a
                href={tab.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-xs font-medium whitespace-nowrap"
              >
                <span>Open on {classification.hostname || 'web'}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {searchLoading && (
            <div className="flex items-center gap-2.5 py-10 text-sm text-[var(--ink-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Searching the web...</span>
            </div>
          )}

          {!searchLoading && searchError && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-5 space-y-2 text-sm">
              <div className="font-semibold text-amber-900 dark:text-amber-200">
                Search hit a temporary error
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300">{searchError}</p>
              <a
                href={tab.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium underline"
              >
                <span>Open search in external browser</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          {!searchLoading && !searchError && searchResults.length === 0 && (
            <div className="py-10 text-sm text-[var(--ink-muted)]">
              No search results returned for &ldquo;{activeSearchQuery}&rdquo;. Try another phrase or open directly on the web.
            </div>
          )}

          {!searchLoading && searchResults.length > 0 && (
            <div className="space-y-4">
              {searchResults.map((result, idx) => (
                <article
                  key={`${result.url}-${idx}`}
                  className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)] font-mono">
                    <span className="truncate">{result.source}</span>
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[var(--ink)] shrink-0 font-sans"
                    >
                      <span>Open tab</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(result.url)}
                    className="text-left text-base sm:text-lg font-semibold accent-text hover:underline leading-snug block"
                  >
                    {result.title}
                  </button>
                  {result.snippet && (
                    <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                      {result.snippet}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      );
    }

    // Fallback for external HTTPS / HTTP URLs with Reader View default + Live Frame toggle
    const safeExternalHref = isSafeHttpLink(tab.url) ? tab.url : 'about:blank';
    return (
      <div className="flex flex-col h-full min-h-[540px]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[var(--surface-alt)] border-b border-[var(--border-subtle)] text-xs">
          <div className="flex items-center gap-2 text-[var(--ink-muted)] min-w-0">
            <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate font-mono">{classification.hostname || tab.url}</span>
            {readerData?.xFrameBlocked && (
              <span className="text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                · Site blocks iframe embedding
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--canvas)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setExternalViewMode('reader')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  externalViewMode === 'reader'
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Reader View
              </button>
              <button
                type="button"
                onClick={() => setExternalViewMode('frame')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  externalViewMode === 'frame'
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Live Frame
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowExternalInfo((v) => !v)}
              className="font-medium accent-text hover:underline whitespace-nowrap shrink-0"
            >
              {showExternalInfo ? 'Hide info' : 'Why reader?'}
            </button>
            <a
              href={safeExternalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] font-medium hover:bg-[var(--canvas)] whitespace-nowrap shrink-0"
            >
              <span>Open in browser</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {showExternalInfo && (
          <div className="px-4 py-3 bg-[var(--surface)] border-b border-[var(--border-subtle)] text-xs text-[var(--ink-muted)]">
            Many websites block embedded frames using <code className="font-mono">X-Frame-Options</code>{' '}
            or <code className="font-mono">Content-Security-Policy</code> headers. Reader View extracts
            clean text on the server so pages actually load here instead of showing a blank box.
            Switch to <strong>Live Frame</strong> for sites that allow embedding, or use{' '}
            <strong>Open in browser</strong> for full interactive pages.
          </div>
        )}

        {externalViewMode === 'reader' ? (
          <div className="flex-1 overflow-auto bg-[var(--canvas)]">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
              {readerLoading && (
                <div className="flex items-center gap-2.5 py-12 text-sm text-[var(--ink-muted)]">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Loading page preview...</span>
                </div>
              )}

              {!readerLoading && readerError && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-5 space-y-3">
                  <div className="font-semibold text-sm text-amber-900 dark:text-amber-200">
                    Could not load Reader View
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300">{readerError}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExternalViewMode('frame')}
                      className="px-3.5 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] text-xs font-medium"
                    >
                      Try Live Frame
                    </button>
                    <a
                      href={safeExternalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl accent-bg text-white text-xs font-medium"
                    >
                      <span>Open in browser</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              )}

              {!readerLoading && readerData && (
                <article className="space-y-6">
                  <header className="space-y-2 pb-5 border-b border-[var(--border-subtle)]">
                    <div className="text-xs font-mono text-[var(--ink-muted)]">
                      {readerData.siteName}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                      {readerData.title}
                    </h1>
                    {readerData.description && (
                      <p className="text-base text-[var(--ink-muted)] leading-relaxed">
                        {readerData.description}
                      </p>
                    )}
                  </header>

                  {readerData.paragraphs.length > 0 ? (
                    <div className="space-y-4 text-sm sm:text-base leading-relaxed">
                      {readerData.paragraphs.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--ink-muted)]">
                      This site renders most content dynamically with JavaScript. Try Live Frame or
                      open it directly in your browser.
                    </p>
                  )}

                  {readerData.links.length > 0 && (
                    <section className="pt-6 border-t border-[var(--border-subtle)] space-y-3">
                      <h2 className="text-sm font-semibold">Links on this page</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {readerData.links.map((link, idx) => (
                          <button
                            key={`${link.url}-${idx}`}
                            type="button"
                            onClick={() => onNavigate(link.url)}
                            className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-left transition-colors"
                          >
                            <div className="text-xs font-medium accent-text truncate">
                              {link.title}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--ink-muted)] truncate mt-0.5">
                              {link.url}
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </article>
              )}
            </div>
          </div>
        ) : (
          <iframe
            title={`WebView preview for ${tab.url}`}
            src={safeExternalHref}
            sandbox={
              settings.javaScriptEnabled
                ? 'allow-scripts allow-forms allow-same-origin'
                : 'allow-forms'
            }
            referrerPolicy="no-referrer"
            className="flex-1 w-full bg-white min-h-[500px] border-0"
          />
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-4rem)]">
      {/* Incognito banner */}
      {tab.isPrivate && (
        <div className="flex items-center justify-center gap-2 px-4 py-1.5 bg-slate-900 text-slate-100 text-xs">
          <EyeOff className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Private tab active — browsing history and cookies will not be saved.</span>
        </div>
      )}

      {/* Browser toolbar & address bar */}
      <div className="sticky top-0 z-20 bg-[var(--surface)] border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label="Go back"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] disabled:opacity-35 transition-colors accent-ring shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onGoForward}
            disabled={!canGoForward}
            aria-label="Go forward"
            className="hidden sm:flex p-2 min-w-[40px] min-h-[40px] items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] disabled:opacity-35 transition-colors accent-ring shrink-0"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onReload}
            aria-label="Reload page"
            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] transition-colors accent-ring shrink-0"
          >
            <RefreshCw
              className={`w-4 h-4 ${tab.isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={onOpenHome}
            aria-label="Open homepage"
            className="hidden md:flex p-2 min-w-[40px] min-h-[40px] items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] transition-colors accent-ring shrink-0"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Omnibox */}
          <form onSubmit={handleAddressSubmit} className="flex-1 min-w-0">
            <div className="flex items-center gap-2 px-3 rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] focus-within:border-[var(--accent)] min-h-[42px]">
              <button
                type="button"
                onClick={() => setShowSecurityCard((v) => !v)}
                aria-label="View connection security details"
                className="shrink-0 p-1 rounded-md hover:bg-[var(--surface-alt)] accent-ring"
              >
                {securityIcon()}
              </button>
              <label htmlFor="browser-address-bar" className="sr-only">
                Address or search bar
              </label>
              <input
                id="browser-address-bar"
                type="text"
                value={addressInput}
                onFocus={(e) => {
                  setIsAddressFocused(true);
                  e.target.select();
                }}
                onBlur={() => setIsAddressFocused(false)}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Search or enter website URL"
                className="flex-1 min-w-0 bg-transparent text-sm font-mono py-2 outline-none placeholder:text-[var(--ink-muted)]"
              />
              <button
                type="button"
                onClick={onToggleBookmark}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
                className="shrink-0 p-1.5 rounded-lg hover:bg-[var(--surface-alt)] accent-ring"
              >
                <Bookmark
                  className={`w-4 h-4 ${isBookmarked ? 'accent-text fill-current' : 'text-[var(--ink-muted)]'}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </form>

          {/* Desktop/Mobile mode & Tabs count */}
          <button
            type="button"
            onClick={() =>
              onUpdateTab({ viewMode: tab.viewMode === 'desktop' ? 'mobile' : 'desktop' })
            }
            aria-label={`Switch to ${tab.viewMode === 'desktop' ? 'mobile' : 'desktop'} mode`}
            className="hidden sm:flex p-2 min-w-[40px] min-h-[40px] items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] transition-colors accent-ring shrink-0"
          >
            {tab.viewMode === 'desktop' ? (
              <Monitor className="w-4 h-4 accent-text" aria-hidden="true" />
            ) : (
              <Smartphone className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenTabs}
            aria-label={`Manage ${tabsCount} open tabs`}
            className="min-w-[40px] min-h-[40px] px-2 flex items-center justify-center rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-xs font-bold tabular-nums shrink-0 accent-ring"
          >
            {tabsCount}
          </button>
        </div>

        {/* Loading progress bar */}
        {tab.isLoading && (
          <div className="h-0.5 w-full bg-[var(--surface-alt)] overflow-hidden">
            <div
              className="h-full accent-bg transition-all duration-150"
              style={{ width: `${tab.progress}%` }}
            />
          </div>
        )}

        {/* Security popover */}
        {showSecurityCard && (
          <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--surface-alt)] text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-semibold flex items-center gap-1.5">
                {securityIcon()}
                <span>
                  {classification.securityLevel === 'internal'
                    ? 'Internal DriveWeb Pro page'
                    : classification.securityLevel === 'secure'
                    ? 'Secure HTTPS connection'
                    : classification.securityLevel === 'ssl_error'
                    ? 'Certificate validation failed (blocked)'
                    : 'Unencrypted HTTP connection'}
                </span>
              </div>
              <div className="text-[var(--ink-muted)] tabular-nums">
                Trackers blocked here: {tab.blockedTrackersOnPage} · JavaScript:{' '}
                {settings.javaScriptEnabled ? 'Enabled' : 'Disabled'} · Zoom: {tab.zoom}%
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateTab({ zoom: Math.max(75, tab.zoom - 15) })}
                aria-label="Zoom out"
                className="p-2 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] hover:opacity-80"
              >
                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="font-mono tabular-nums px-1">{tab.zoom}%</span>
              <button
                type="button"
                onClick={() => onUpdateTab({ zoom: Math.min(150, tab.zoom + 15) })}
                aria-label="Zoom in"
                className="p-2 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] hover:opacity-80"
              >
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Rendered page surface */}
      <div className="flex-1 bg-[var(--canvas)] overflow-auto">
        <div
          className={`mx-auto transition-all duration-150 ${
            !isExternalHttp && viewportMode === 'phone'
              ? 'max-w-[460px] my-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-sm overflow-hidden'
              : !isExternalHttp && viewportMode === 'tablet'
              ? 'max-w-[820px] my-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-sm overflow-hidden'
              : 'w-full min-h-full'
          }`}
          style={!isExternalHttp ? { fontSize: `${Math.round(scaleFactor * 100)}%` } : undefined}
        >
          {renderBuiltInPage()}
        </div>
      </div>

      {/* Subtle bottom page bar for quick built-in destinations */}
      <div className="hidden lg:flex items-center justify-between gap-4 px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--surface)] text-xs text-[var(--ink-muted)]">
        <div className="flex items-center gap-3">
          <span>Quick pages:</span>
          {[
            { label: 'YouTube (Parked)', url: 'driveweb://youtube' },
            { label: 'Docs', url: 'driveweb://docs' },
            { label: 'Media', url: 'driveweb://media' },
            { label: 'Digest', url: 'driveweb://news' },
            { label: 'Privacy Lab', url: 'driveweb://privacy-test' },
            { label: 'Downloads Lab', url: 'driveweb://downloads-lab' },
          ].map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => onNavigate(item.url)}
              className={`hover:text-[var(--ink)] transition-colors ${
                tab.url === item.url ? 'accent-text font-medium' : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span>Viewport:</span>
          {(['phone', 'tablet', 'desktop'] as MediaViewportMode[]).map((vm) => (
            <button
              key={vm}
              type="button"
              onClick={() => {
                setViewportMode(vm);
                onUpdateTab({ viewMode: vm === 'desktop' ? 'desktop' : 'mobile' });
              }}
              className={`capitalize px-2 py-1 rounded ${
                viewportMode === vm ? 'accent-soft-bg font-medium' : 'hover:bg-[var(--surface-alt)]'
              }`}
            >
              {vm}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
