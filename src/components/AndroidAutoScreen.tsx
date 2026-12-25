import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Car,
  CheckCircle2,
  Compass,
  Headphones,
  Info,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Smartphone,
  Tv,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { BookmarkItem, CarTemplateId, PrivacyMetrics } from '../types';
import { ASSETS } from '../data/seedData';
import { DRIVE_AUDIO_TRACKS, getAmbientTrackUrl } from '../utils/audioSynth';
import { formatDuration } from '../utils/browserEngine';
import { ParkedYouTubePlayer } from './ParkedYouTubePlayer';

interface AndroidAutoScreenProps {
  bookmarks: BookmarkItem[];
  privacyMetrics: PrivacyMetrics;
  onOpenOnPhone: (url: string) => void;
  onOpenRearStereo?: () => void;
}

export const AndroidAutoScreen: React.FC<AndroidAutoScreenProps> = ({
  bookmarks,
  privacyMetrics,
  onOpenOnPhone,
  onOpenRearStereo,
}) => {
  const [connected, setConnected] = useState(true);
  const [drivingState, setDrivingState] = useState<'parked' | 'driving'>('driving');
  const [template, setTemplate] = useState<CarTemplateId>('list');
  const [handoffMessage, setHandoffMessage] = useState<string | null>(null);

  // Real audio player state inside the Media template
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [trackIdx, setTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeSec, setTimeSec] = useState(0);
  const currentTrack = DRIVE_AUDIO_TRACKS[trackIdx];
  const audioUrl = useMemo(() => getAmbientTrackUrl(currentTrack), [currentTrack]);

  useEffect(() => {
    if (!connected && audioRef.current) {
      audioRef.current.pause();
    }
  }, [connected]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  };

  const triggerHandoff = (label: string, url: string) => {
    setHandoffMessage(`Sent "${label}" to your Android phone. Full browsing stays on the handset.`);
    onOpenOnPhone(url);
  };

  const renderCarTemplate = () => {
    if (!connected) {
      return (
        <div className="flex flex-col items-center justify-center text-center h-full min-h-[340px] px-6 text-slate-300">
          <WifiOff className="w-10 h-10 text-slate-500 mb-3" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-white">Vehicle display disconnected</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-md">
            Connect via USB or wireless Android Auto to render approved Car App Library templates.
          </p>
        </div>
      );
    }

    if (template === 'list') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-lg font-semibold text-white">DriveWeb Pro</h3>
            <span className="text-xs text-slate-400">ListTemplate</span>
          </div>
          <div className="space-y-2">
            {[
              {
                title: 'Audio Companion',
                subtitle: 'Stream ambient audio through Media3 Session',
                icon: Headphones,
                onClick: () => setTemplate('media'),
              },
              {
                title: 'Parked YouTube Video',
                subtitle:
                  drivingState === 'parked'
                    ? 'Unlocked while parked — phone or Automotive OS'
                    : 'Locked automatically while vehicle is moving',
                icon: Tv,
                onClick: () => setTemplate('video'),
              },
              {
                title: 'Saved Reading Queue',
                subtitle: `${bookmarks.length} bookmarked items — open full pages on phone`,
                icon: Bookmark,
                onClick: () => setTemplate('grid'),
              },
              {
                title: 'Security & Privacy Summary',
                subtitle: `${privacyMetrics.totalTrackersBlocked} trackers blocked · Strict SSL enabled`,
                icon: ShieldCheck,
                onClick: () => setTemplate('pane'),
              },
              {
                title: 'Why full WebView is restricted',
                subtitle: 'Official Android for Cars distraction guideline notice',
                icon: Info,
                onClick: () => setTemplate('message'),
              },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <button
                  key={row.title}
                  type="button"
                  onClick={row.onClick}
                  className="w-full flex items-center gap-4 p-4 min-h-[68px] rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-medium text-white truncate">{row.title}</div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">{row.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (template === 'media') {
      return (
        <div className="flex flex-col md:flex-row items-center gap-6 h-full py-2">
          <img
            src={ASSETS.mediaCover}
            alt="Album art"
            referrerPolicy="no-referrer"
            className="w-44 h-44 rounded-2xl object-cover border border-slate-800 shrink-0"
          />
          <div className="flex-1 min-w-0 w-full space-y-4">
            <div>
              <div className="text-xs text-slate-400">MediaBrowserServiceCompat · Approved audio</div>
              <h3 className="text-2xl font-bold text-white truncate mt-1">{currentTrack.title}</h3>
              <p className="text-sm text-slate-300">{currentTrack.artist}</p>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${Math.min(100, (timeSec / currentTrack.durationSec) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 font-mono tabular-nums">
                <span>{formatDuration(timeSec)}</span>
                <span>{formatDuration(currentTrack.durationSec)}</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setTrackIdx((i) => (i - 1 + DRIVE_AUDIO_TRACKS.length) % DRIVE_AUDIO_TRACKS.length);
                  setTimeSec(0);
                }}
                aria-label="Previous car audio track"
                className="w-14 h-14 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
              >
                <SkipBack className="w-6 h-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause car audio' : 'Play car audio'}
                className="w-16 h-16 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center"
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7" aria-hidden="true" />
                ) : (
                  <Play className="w-7 h-7 ml-1" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrackIdx((i) => (i + 1) % DRIVE_AUDIO_TRACKS.length);
                  setTimeSec(0);
                }}
                aria-label="Next car audio track"
                className="w-14 h-14 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
              >
                <SkipForward className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (template === 'grid') {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-lg font-semibold text-white">Saved Queue (Open on Phone)</h3>
            <span className="text-xs text-slate-400">GridTemplate</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {bookmarks.slice(0, 6).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() =>
                  drivingState === 'parked'
                    ? triggerHandoff(bm.title, bm.url)
                    : setHandoffMessage(
                        'Full webpage handoff paused while driving. Pull over or switch to Parked mode.'
                      )
                }
                className="flex flex-col items-start gap-2 p-4 min-h-[104px] rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left transition-colors"
              >
                <Compass className="w-5 h-5 text-blue-400" aria-hidden="true" />
                <div className="text-sm font-medium text-white line-clamp-2">{bm.title}</div>
                <div className="text-xs text-slate-400 mt-auto">
                  {drivingState === 'parked' ? 'Tap to open on phone' : 'Locked while driving'}
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (template === 'pane') {
      return (
        <div className="space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-lg font-semibold text-white">Browser Privacy Status</h3>
            <span className="text-xs text-slate-400">PaneTemplate</span>
          </div>
          <div className="space-y-3 text-slate-200">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span>Trackers blocked</span>
              <span className="font-mono tabular-nums font-semibold">
                {privacyMetrics.totalTrackersBlocked}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span>Invalid SSL certificates refused</span>
              <span className="font-mono tabular-nums font-semibold">
                {privacyMetrics.sslErrorsRefused}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span>Driving restriction mode</span>
              <span className="font-semibold capitalize">{drivingState}</span>
            </div>
          </div>
        </div>
      );
    }

    if (template === 'video') {
      return (
        <ParkedYouTubePlayer
          locked={drivingState === 'driving'}
          compact
          onSwitchToParked={() => setDrivingState('parked')}
          onSwitchToAudio={() => setTemplate('media')}
        />
      );
    }

    return (
      <div className="flex flex-col items-center justify-center text-center h-full min-h-[300px] px-4 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-800 text-amber-400 flex items-center justify-center">
          <Lock className="w-7 h-7" aria-hidden="true" />
        </div>
        <h3 className="text-xl font-semibold text-white">MessageTemplate — Safety Policy</h3>
        <p className="text-sm text-slate-300 max-w-lg leading-relaxed">
          Google’s Android Auto policies prohibit arbitrary WebView browsers and unrestricted
          video playback on vehicle displays. DriveWeb Pro surfaces only approved templated
          summaries and audio playback in the car while keeping full browsing safely on your phone.
        </p>
        <button
          type="button"
          onClick={() => triggerHandoff('Android Auto Docs', 'driveweb://docs')}
          className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
        >
          <Smartphone className="w-4 h-4" aria-hidden="true" />
          <span>Open full documentation on phone</span>
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Android Auto Companion
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Official Android for Cars App Library template preview with distraction-optimized controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenRearStereo && (
            <button
              type="button"
              onClick={onOpenRearStereo}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            >
              <Tv className="w-4 h-4" aria-hidden="true" />
              <span>Rear Stereo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setConnected((c) => !c)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              connected
                ? 'border-emerald-600/40 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--ink)]'
            }`}
          >
            {connected ? (
              <Wifi className="w-4 h-4" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{connected ? 'Connected' : 'Disconnected'}</span>
          </button>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-subtle)]">
            {(['driving', 'parked'] as const).map((state) => (
              <button
                key={state}
                type="button"
                onClick={() => setDrivingState(state)}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-sm font-medium capitalize whitespace-nowrap shrink-0 ${
                  drivingState === state
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {state}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Head unit simulator bezel */}
      <section
        aria-label="Android Auto head unit preview"
        className="rounded-[2rem] bg-slate-950 border-4 border-slate-800 p-4 sm:p-6 shadow-2xl space-y-4"
      >
        {/* Automotive status bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <Car className="w-4 h-4 text-slate-200" aria-hidden="true" />
            <span className="text-white font-medium">Head Unit Preview</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{drivingState} state</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'list', label: 'List' },
              { id: 'media', label: 'Media' },
              { id: 'video', label: 'Video' },
              { id: 'grid', label: 'Grid' },
              { id: 'pane', label: 'Pane' },
              { id: 'message', label: 'Notice' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  template === t.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active template viewport */}
        <div className="rounded-2xl bg-slate-950 border border-slate-800/80 p-5 sm:p-6 min-h-[360px]">
          {renderCarTemplate()}
        </div>

        {handoffMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 text-xs text-blue-100">
            {handoffMessage}
          </div>
        )}

        <audio
          ref={audioRef}
          src={audioUrl}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setTimeSec(e.currentTarget.currentTime)}
          onEnded={() => {
            setTrackIdx((i) => (i + 1) % DRIVE_AUDIO_TRACKS.length);
            setTimeSec(0);
          }}
        />
      </section>

      {/* Official Platform Restriction Matrix */}
      <section className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)]">
          <h2 className="text-base font-semibold">Official Android Auto capability matrix</h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            What is approved under Android for Cars APIs vs. restricted features that remain on the phone.
          </p>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {[
            {
              feature: 'Audio playback & Media Session controls',
              supported: true,
              note: 'Supported via MediaBrowserServiceCompat and Media3 Session.',
            },
            {
              feature: 'Templated lists, panes, grids, and safety notices',
              supported: true,
              note: 'Supported via androidx.car.app.CarAppService with distraction limits.',
            },
            {
              feature: 'Parked handoff to phone browser',
              supported: true,
              note: 'Approved pattern to launch full web pages safely on the handset.',
            },
            {
              feature: 'Arbitrary WebView browsing on car dashboard',
              supported: false,
              note: 'Not permitted on Android Auto; kept exclusively on the phone app.',
            },
            {
              feature: 'Parked YouTube video (phone / Android Automotive OS)',
              supported: true,
              note: 'Available in Parked mode only; stops immediately when switching to Driving.',
            },
            {
              feature: 'Video playback while driving or on standard Android Auto',
              supported: false,
              note: 'Restricted by Google for driver safety; keep driving sessions audio-only.',
            },
          ].map((row) => (
            <div key={row.feature} className="p-4 sm:px-6 flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-medium">{row.feature}</div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">{row.note}</div>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium shrink-0">
                {row.supported ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-700 dark:text-emerald-400">Supported</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
                    <span className="text-red-700 dark:text-red-400">Phone only</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
