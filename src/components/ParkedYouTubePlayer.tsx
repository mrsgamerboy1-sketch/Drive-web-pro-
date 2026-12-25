import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Headphones,
  Loader2,
  Play,
  Search,
  ShieldCheck,
  Tv,
} from 'lucide-react';
import { parseYouTubeVideoId } from '../utils/browserEngine';

interface YouTubeSearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
  videoId?: string | null;
}

interface ParkedYouTubePlayerProps {
  locked?: boolean;
  initialInput?: string;
  compact?: boolean;
  onSwitchToParked?: () => void;
  onSwitchToAudio?: () => void;
  onOpenExternalUrl?: (url: string) => void;
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export const ParkedYouTubePlayer: React.FC<ParkedYouTubePlayerProps> = ({
  locked = false,
  initialInput = '',
  compact = false,
  onSwitchToParked,
  onSwitchToAudio,
  onOpenExternalUrl,
}) => {
  const [linkInput, setLinkInput] = useState(initialInput);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(() =>
    initialInput ? parseYouTubeVideoId(initialInput) : null
  );
  const [activeTitle, setActiveTitle] = useState<string>('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<YouTubeSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (!initialInput) return;
    setLinkInput(initialInput);
    const parsed = parseYouTubeVideoId(initialInput);
    if (parsed) {
      setActiveVideoId(parsed);
      setLinkError(null);
    }
  }, [initialInput]);

  const handleLoadLink = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseYouTubeVideoId(linkInput);
    if (!id) {
      setLinkError(
        'Enter a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., Shorts) or an 11-character video ID.'
      );
      return;
    }
    setActiveVideoId(id);
    setActiveTitle('');
    setLinkError(null);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setIsSearching(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      const res = await fetch(`/api/search?mode=youtube&q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: YouTubeSearchResult[]; error?: string };
      if (!res.ok) {
        setSearchResults([]);
        setSearchError(data.error || 'Could not search YouTube right now.');
      } else {
        const filtered = (data.results ?? []).filter(
          (item) => item.videoId && isSafeHttpUrl(item.url)
        );
        setSearchResults(filtered);
      }
    } catch {
      setSearchResults([]);
      setSearchError('Search service is unavailable right now. You can still paste any YouTube link above.');
    } finally {
      setIsSearching(false);
    }
  };

  if (locked) {
    return (
      <div className="flex flex-col items-center justify-center text-center min-h-[320px] px-5 py-8 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h3 className="text-xl font-semibold text-white">Video paused while driving</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            For safety, YouTube playback stops completely when the vehicle is moving. Park safely
            to watch video, or switch to the audio companion.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {onSwitchToParked && (
            <button
              type="button"
              onClick={onSwitchToParked}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Switch to Parked mode</span>
            </button>
          )}
          {onSwitchToAudio && (
            <button
              type="button"
              onClick={onSwitchToAudio}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium transition-colors"
            >
              <Headphones className="w-4 h-4" aria-hidden="true" />
              <span>Audio companion</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const containerCls = compact
    ? 'space-y-4 text-slate-100'
    : 'max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6';

  const cardSurface = compact
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-[var(--surface)] border-[var(--border-subtle)]';

  const inputSurface = compact
    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-400'
    : 'bg-[var(--canvas)] border-[var(--border-subtle)] text-[var(--ink)] placeholder:text-[var(--ink-muted)]';

  const mutedText = compact ? 'text-slate-400' : 'text-[var(--ink-muted)]';

  const embedUrl = activeVideoId
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeVideoId)}?rel=0`
    : null;
  const watchUrl = activeVideoId
    ? `https://www.youtube.com/watch?v=${encodeURIComponent(activeVideoId)}`
    : 'https://www.youtube.com/';

  return (
    <div className={containerCls}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={compact ? 'text-lg font-semibold text-white' : 'text-2xl sm:text-3xl font-bold tracking-tight'}>
            YouTube — Parked Mode
          </h2>
          <p className={`text-xs sm:text-sm mt-1 ${mutedText} max-w-2xl`}>
            Watch YouTube on your phone or tablet while parked, or on Android Automotive OS displays
            with built-in parked video. Regular Android Auto dashboards restrict video playback.
          </p>
        </div>
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            compact
              ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              : 'border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]'
          }`}
        >
          <span>{activeVideoId ? 'Open on YouTube' : 'Open YouTube.com'}</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Paste URL or Video ID */}
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${cardSurface}`}>
        <form onSubmit={handleLoadLink} className="flex flex-col sm:flex-row gap-2.5">
          <label htmlFor={compact ? 'car-yt-input' : 'browser-yt-input'} className="sr-only">
            YouTube link or video ID
          </label>
          <input
            id={compact ? 'car-yt-input' : 'browser-yt-input'}
            type="text"
            value={linkInput}
            onChange={(e) => {
              setLinkInput(e.target.value);
              if (linkError) setLinkError(null);
            }}
            placeholder="Paste a YouTube link (youtube.com/watch?v=... or youtu.be/...) or 11-char ID"
            className={`flex-1 min-w-0 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-sm outline-none focus:border-blue-500 ${inputSurface}`}
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Load video</span>
          </button>
        </form>
        {linkError && (
          <p className="text-xs text-red-500 dark:text-red-400" role="alert">
            {linkError}
          </p>
        )}
      </div>

      {/* Embedded Video Stage */}
      <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
        {embedUrl ? (
          <div>
            <div className="aspect-video w-full bg-black">
              <iframe
                key={activeVideoId}
                title={activeTitle || 'YouTube parked mode video player'}
                src={embedUrl}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <div className={`px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${mutedText}`}>
              <span className="truncate font-medium">
                {activeTitle ? activeTitle : `Video ID: ${activeVideoId}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveVideoId(null);
                  setActiveTitle('');
                }}
                className="underline hover:text-blue-400 whitespace-nowrap shrink-0"
              >
                Clear player
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center px-6 py-12 space-y-2.5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${compact ? 'bg-slate-800 text-slate-300' : 'bg-[var(--surface-alt)] text-[var(--ink-muted)]'}`}>
              <Tv className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="text-sm font-medium">Ready to play when you are parked</div>
            <p className={`text-xs max-w-md ${mutedText}`}>
              Paste any YouTube video link above or search below to play videos inside DriveWeb Pro
              using privacy-enhanced YouTube embeds.
            </p>
          </div>
        )}
      </div>

      {/* Search YouTube Videos */}
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${cardSurface}`}>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Search YouTube videos</h3>
          <p className={`text-xs ${mutedText}`}>
            Finds real YouTube video links you can play directly above.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <label htmlFor={compact ? 'car-yt-search' : 'browser-yt-search'} className="sr-only">
            Search YouTube videos
          </label>
          <div className="relative flex-1 min-w-0">
            <Search
              className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedText}`}
              aria-hidden="true"
            />
            <input
              id={compact ? 'car-yt-search' : 'browser-yt-search'}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search videos, music, podcasts, car reviews..."
              className={`w-full pl-10 pr-3.5 py-2.5 min-h-[44px] rounded-xl border text-sm outline-none focus:border-blue-500 ${inputSurface}`}
            />
          </div>
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors disabled:opacity-50 ${
              compact
                ? 'bg-slate-800 hover:bg-slate-700 text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--surface-alt)] hover:bg-[var(--canvas)]'
            }`}
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Search</span>
          </button>
        </form>

        {searchError && (
          <p className="text-xs text-amber-500 dark:text-amber-400" role="alert">
            {searchError}
          </p>
        )}

        {isSearching && (
          <div className={`text-xs py-4 flex items-center gap-2 ${mutedText}`}>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Searching YouTube videos...</span>
          </div>
        )}

        {!isSearching && hasSearched && !searchError && searchResults.length === 0 && (
          <div className={`text-xs py-4 space-y-2 ${mutedText}`}>
            <p>No embeddable video results came back for &ldquo;{searchQuery.trim()}&rdquo;.</p>
            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery.trim())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline text-blue-500"
            >
              <span>Search directly on YouTube.com</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        {searchResults.length > 0 && (
          <div className={`divide-y ${compact ? 'divide-slate-800' : 'divide-[var(--border-subtle)]'}`}>
            {searchResults.map((item) => (
              <div
                key={item.videoId || item.url}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm font-medium truncate">{item.title}</div>
                  {item.snippet && (
                    <p className={`text-xs line-clamp-2 ${mutedText}`}>{item.snippet}</p>
                  )}
                  <div className={`text-[11px] font-mono ${mutedText}`}>
                    {item.source} · {item.videoId}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.videoId) return;
                      setActiveVideoId(item.videoId);
                      setActiveTitle(item.title);
                      setLinkInput(item.url);
                      setLinkError(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play video</span>
                  </button>
                  {onOpenExternalUrl ? (
                    <button
                      type="button"
                      onClick={() => onOpenExternalUrl(item.url)}
                      className={`inline-flex items-center gap-1 px-2.5 py-2 min-h-[38px] rounded-xl border text-xs ${
                        compact
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-[var(--border-subtle)] hover:bg-[var(--surface-alt)]'
                      }`}
                      aria-label={`Open ${item.title} on YouTube`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 px-2.5 py-2 min-h-[38px] rounded-xl border text-xs ${
                        compact
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : 'border-[var(--border-subtle)] hover:bg-[var(--surface-alt)]'
                      }`}
                      aria-label={`Open ${item.title} on YouTube`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
