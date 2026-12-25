import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ExternalLink,
  Globe,
  ListVideo,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { parseYouTubeVideoId } from '../utils/browserEngine';
import { RearStereoBrowser } from './RearStereoBrowser';

export interface StereoQueueItem {
  videoId: string;
  title: string;
  url: string;
  channel: string;
}

interface YouTubeSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
  videoId?: string | null;
}

interface RearStereoScreenProps {
  onExit: () => void;
}

const QUEUE_STORAGE_KEY = 'driveweb_rear_stereo_queue_v1';
const CURRENT_STORAGE_KEY = 'driveweb_rear_stereo_current_v1';

const TOPIC_PRESETS = [
  'Trending music videos',
  'Relaxing road trip lofi',
  'Car reviews 4K',
  'Standup comedy',
  'Kids cartoons',
  'Travel documentaries',
];

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function loadStoredQueue(): StereoQueueItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StereoQueueItem =>
        item &&
        typeof item.videoId === 'string' &&
        /^[a-zA-Z0-9_-]{11}$/.test(item.videoId) &&
        typeof item.title === 'string' &&
        typeof item.url === 'string' &&
        isSafeHttpUrl(item.url)
    );
  } catch {
    return [];
  }
}

function loadStoredCurrent(): StereoQueueItem | null {
  try {
    const raw = localStorage.getItem(CURRENT_STORAGE_KEY);
    if (!raw) return null;
    const item = JSON.parse(raw);
    if (
      item &&
      typeof item.videoId === 'string' &&
      /^[a-zA-Z0-9_-]{11}$/.test(item.videoId) &&
      typeof item.title === 'string' &&
      typeof item.url === 'string' &&
      isSafeHttpUrl(item.url)
    ) {
      return item as StereoQueueItem;
    }
    return null;
  } catch {
    return null;
  }
}

export const RearStereoScreen: React.FC<RearStereoScreenProps> = ({ onExit }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [queue, setQueue] = useState<StereoQueueItem[]>(() => loadStoredQueue());
  const [current, setCurrent] = useState<StereoQueueItem | null>(() => loadStoredCurrent());

  const [theaterMode, setTheaterMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [stereoMode, setStereoMode] = useState<'youtube' | 'browser'>('youtube');
  const [showQueuePanel, setShowQueuePanel] = useState(true);
  const [showLinkForm, setShowLinkForm] = useState(false);

  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<YouTubeSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeTopic, setActiveTopic] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    } catch {
      // ignore storage quota errors
    }
  }, [queue]);

  useEffect(() => {
    try {
      if (current) {
        localStorage.setItem(CURRENT_STORAGE_KEY, JSON.stringify(current));
      } else {
        localStorage.removeItem(CURRENT_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [current]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const runSearch = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;
    setActiveTopic(q);
    setQuery(q);
    setIsSearching(true);
    setSearchError(null);

    try {
      const res = await fetch(`/api/search?mode=youtube&q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: YouTubeSearchResult[]; error?: string };
      if (!res.ok) {
        setResults([]);
        setSearchError(data.error || 'Could not load YouTube videos right now.');
        return;
      }
      const valid = (data.results ?? []).filter(
        (item) => item.videoId && /^[a-zA-Z0-9_-]{11}$/.test(item.videoId) && isSafeHttpUrl(item.url)
      );
      setResults(valid);
    } catch {
      setResults([]);
      setSearchError('Search is temporarily unavailable. You can still paste any YouTube link.');
    } finally {
      setIsSearching(false);
    }
  };

  // Pre-load music videos once on first visit if user has no results yet
  useEffect(() => {
    if (results.length === 0 && !activeTopic) {
      void runSearch(TOPIC_PRESETS[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playItem = (item: StereoQueueItem, addToQueueIfMissing = true) => {
    setCurrent(item);
    if (addToQueueIfMissing) {
      setQueue((prev) =>
        prev.some((q) => q.videoId === item.videoId) ? prev : [...prev, item]
      );
    }
  };

  const addToQueue = (item: StereoQueueItem) => {
    setQueue((prev) =>
      prev.some((q) => q.videoId === item.videoId) ? prev : [...prev, item]
    );
  };

  const removeFromQueue = (videoId: string) => {
    setQueue((prev) => prev.filter((q) => q.videoId !== videoId));
  };

  const currentIdx = current ? queue.findIndex((q) => q.videoId === current.videoId) : -1;

  const playPrev = () => {
    if (queue.length === 0) return;
    const prevIdx = currentIdx <= 0 ? queue.length - 1 : currentIdx - 1;
    playItem(queue[prevIdx], false);
  };

  const playNext = () => {
    if (queue.length === 0) return;
    const nextIdx = currentIdx < 0 || currentIdx >= queue.length - 1 ? 0 : currentIdx + 1;
    playItem(queue[nextIdx], false);
  };

  const handleLoadLink = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseYouTubeVideoId(linkInput);
    if (!id) {
      setLinkError('Paste a valid YouTube link (youtube.com/watch?v=..., youtu.be/...) or 11-character ID.');
      return;
    }
    setLinkError(null);
    const item: StereoQueueItem = {
      videoId: id,
      title: `YouTube Video (${id})`,
      url: `https://www.youtube.com/watch?v=${id}`,
      channel: 'youtube.com',
    };
    playItem(item);
    setLinkInput('');
    setShowLinkForm(false);
  };

  const toggleFullscreen = async () => {
    if (theaterMode && !document.fullscreenElement) {
      setTheaterMode(false);
      return;
    }
    const el = stageRef.current;
    if (el?.requestFullscreen && !document.fullscreenElement) {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // Fallback to in-page theater mode when fullscreen API is blocked
      }
    }
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
        return;
      } catch {
        // fall through
      }
    }
    setTheaterMode((t) => !t);
  };

  const embedUrl = current
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(current.videoId)}?rel=0`
    : null;

  const isExpanded = theaterMode || isFullscreen;

  return (
    <div
      ref={stageRef}
      className={`bg-slate-950 text-slate-100 flex flex-col ${
        theaterMode ? 'fixed inset-0 z-50 h-screen overflow-y-auto' : 'min-h-[calc(100vh-52px)] lg:min-h-screen'
      }`}
    >
      {/* Rear Stereo Top Bar */}
      <header className="px-3 sm:px-5 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to home"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center shrink-0 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight truncate">
              Rear Stereo
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Passenger rear-seat display · Keep driver attention on the road
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mode Toggle: YouTube | Browser */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => setStereoMode('youtube')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                stereoMode === 'youtube'
                  ? 'bg-red-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" aria-hidden="true" />
              <span>YouTube</span>
            </button>
            <button
              type="button"
              onClick={() => setStereoMode('browser')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                stereoMode === 'browser'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Browser</span>
            </button>
          </div>

          {stereoMode === 'youtube' && (
            <>
              <button
                type="button"
                onClick={() => setShowLinkForm((v) => !v)}
                className="hidden sm:inline-flex items-center px-3 py-2 min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium whitespace-nowrap transition-colors"
              >
                {showLinkForm ? 'Hide link' : 'Paste link'}
              </button>
              <button
                type="button"
                onClick={() => setShowQueuePanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                  showQueuePanel
                    ? 'bg-blue-600/25 text-blue-300 border border-blue-500/40'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <ListVideo className="w-4 h-4" aria-hidden="true" />
                <span>Queue ({queue.length})</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isExpanded ? 'Exit full screen' : 'Enter full screen'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium whitespace-nowrap transition-colors"
          >
            {isExpanded ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">{isExpanded ? 'Exit full' : 'Full screen'}</span>
          </button>
        </div>
      </header>

      {stereoMode === 'browser' ? (
        <RearStereoBrowser
          onOpenYouTube={(videoId, url) => {
            setStereoMode('youtube');
            if (videoId) {
              playItem({
                videoId,
                title: `YouTube Video (${videoId})`,
                url: url || `https://www.youtube.com/watch?v=${videoId}`,
                channel: 'youtube.com',
              });
            }
          }}
        />
      ) : (
        <>

      {/* Optional Paste YouTube Link Strip */}
      {showLinkForm && (
        <div className="px-4 sm:px-6 py-3 bg-slate-900/90 border-b border-slate-800">
          <form onSubmit={handleLoadLink} className="max-w-4xl mx-auto flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="rear-stereo-link" className="sr-only">
              YouTube video URL or ID
            </label>
            <input
              id="rear-stereo-link"
              type="text"
              value={linkInput}
              onChange={(e) => {
                setLinkInput(e.target.value);
                if (linkError) setLinkError(null);
              }}
              placeholder="Paste youtube.com/watch?v=... or youtu.be/... link"
              className="flex-1 min-w-0 px-4 py-3 min-h-[48px] rounded-xl bg-slate-950 border border-slate-700 text-white text-sm placeholder:text-slate-400 outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Play now</span>
            </button>
          </form>
          {linkError && (
            <p className="max-w-4xl mx-auto mt-2 text-xs text-red-400" role="alert">
              {linkError}
            </p>
          )}
        </div>
      )}

      {/* Main Theater + Queue Grid */}
      <div className="flex-1 p-3 sm:p-5 lg:p-6 space-y-6 max-w-[1600px] w-full mx-auto">
        <div className={`grid gap-4 lg:gap-5 ${showQueuePanel && !theaterMode ? 'lg:grid-cols-[1fr_340px]' : 'grid-cols-1'}`}>
          {/* Big 16:9 Stereo Video Stage */}
          <div className="space-y-3 min-w-0">
            <div className="rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-2xl">
              {embedUrl && current ? (
                <div className="aspect-video w-full">
                  <iframe
                    key={current.videoId}
                    title={current.title}
                    src={embedUrl}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              ) : (
                <div className="aspect-video w-full flex flex-col items-center justify-center text-center px-6 space-y-3 bg-gradient-to-b from-slate-900 to-black">
                  <div className="w-16 h-16 rounded-2xl bg-red-600/20 text-red-400 flex items-center justify-center">
                    <Tv className="w-8 h-8" aria-hidden="true" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h2 className="text-xl font-semibold text-white">Ready for rear-seat playback</h2>
                    <p className="text-sm text-slate-400">
                      Tap any video below or search YouTube to play widescreen on your car rear stereo.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Large Stereo Transport Controls */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={playPrev}
                  disabled={queue.length === 0}
                  aria-label="Previous queued video"
                  className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 flex items-center justify-center transition-colors"
                >
                  <SkipBack className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={playNext}
                  disabled={queue.length === 0}
                  aria-label="Next queued video"
                  className="w-11 h-11 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white flex items-center justify-center transition-colors"
                >
                  <SkipForward className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-white truncate">
                  {current ? current.title : 'Nothing playing'}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {current
                    ? current.channel || 'YouTube'
                    : 'Choose a video below or paste a YouTube link'}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {current && (
                  <>
                    <a
                      href={current.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap"
                    >
                      <span className="hidden sm:inline">YouTube</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setCurrent(null)}
                      aria-label="Stop current video"
                      className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Up Next Queue Panel */}
          {showQueuePanel && !theaterMode && (
            <aside className="rounded-2xl bg-slate-900 border border-slate-800 flex flex-col max-h-[520px] lg:max-h-full overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <ListVideo className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  <span>Up next queue</span>
                </div>
                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQueue([])}
                    className="text-xs text-slate-400 hover:text-red-400 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-800">
                {queue.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Your rear-seat playlist is empty. Tap <strong>+ Queue</strong> on any video below
                    to line up music or shows for the trip.
                  </div>
                ) : (
                  queue.map((item, idx) => {
                    const isPlaying = current?.videoId === item.videoId;
                    return (
                      <div
                        key={item.videoId}
                        className={`p-3 flex items-center gap-2.5 ${
                          isPlaying ? 'bg-blue-600/15' : 'hover:bg-slate-800/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => playItem(item, false)}
                          className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                        >
                          <span className="w-6 text-xs font-mono tabular-nums text-slate-400 text-center shrink-0">
                            {isPlaying ? '▶' : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-xs sm:text-sm font-medium truncate ${
                                isPlaying ? 'text-blue-300' : 'text-white'
                              }`}
                            >
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {item.channel || 'youtube.com'}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(item.videoId)}
                          aria-label={`Remove ${item.title} from queue`}
                          className="w-9 h-9 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-red-400 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          )}
        </div>

        {/* Search & Topic Presets (Hidden during Theater mode) */}
        {!theaterMode && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch(query);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <label htmlFor="rear-stereo-search" className="sr-only">
                Search YouTube for rear stereo
              </label>
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="rear-stereo-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search YouTube songs, movies, kids shows, podcasts..."
                  className="w-full pl-11 pr-4 py-3 min-h-[48px] rounded-xl bg-slate-950 border border-slate-700 text-white text-sm placeholder:text-slate-400 outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching || !query.trim()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold whitespace-nowrap shrink-0"
              >
                {isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Search YouTube</span>
              </button>
            </form>

            {/* Quick topic chips for easy stereo tapping */}
            <div className="flex flex-wrap gap-2">
              {TOPIC_PRESETS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => void runSearch(topic)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    activeTopic === topic
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>

            {searchError && (
              <p className="text-xs text-amber-400" role="alert">
                {searchError}
              </p>
            )}

            {isSearching && (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Loading YouTube videos...</span>
              </div>
            )}

            {!isSearching && results.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {results.map((item) => {
                  const queueItem: StereoQueueItem = {
                    videoId: item.videoId!,
                    title: item.title,
                    url: item.url,
                    channel: item.snippet || item.source,
                  };
                  const inQueue = queue.some((q) => q.videoId === item.videoId);
                  return (
                    <div
                      key={item.videoId}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-white line-clamp-2 leading-snug">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {item.snippet || item.source}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => playItem(queueItem)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-medium whitespace-nowrap"
                        >
                          <Play className="w-4 h-4" aria-hidden="true" />
                          <span>Play</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => addToQueue(queueItem)}
                          disabled={inQueue}
                          className="inline-flex items-center justify-center gap-1 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs sm:text-sm font-medium whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                          <span>{inQueue ? 'Queued' : 'Queue'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
        </>
      )}
    </div>
  );
};
