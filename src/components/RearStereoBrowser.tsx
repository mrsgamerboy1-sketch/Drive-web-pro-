import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Home,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  Tv,
} from 'lucide-react';
import {
  classifyNavigationInput,
  extractSearchQueryFromUrl,
  isYouTubeDomain,
  parseYouTubeVideoId,
} from '../utils/browserEngine';

interface RearStereoBrowserProps {
  onOpenYouTube: (videoId?: string, url?: string) => void;
}

interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

interface ReaderPageData {
  url: string;
  finalUrl: string;
  xFrameBlocked: boolean;
  title: string;
  description: string;
  siteName: string;
  paragraphs: string[];
  links: Array<{ title: string; url: string }>;
}

const QUICK_SITES = [
  { label: 'YouTube', url: 'stereo://youtube', desc: 'Watch videos', accent: 'bg-red-600' },
  { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Main_Page', desc: 'Encyclopedia', accent: 'bg-slate-600' },
  { label: 'BBC News', url: 'https://www.bbc.com/news', desc: 'World news', accent: 'bg-rose-700' },
  { label: 'ESPN', url: 'https://www.espn.com', desc: 'Sports & scores', accent: 'bg-amber-700' },
  { label: 'Weather', url: 'https://www.weather.gov', desc: 'Forecasts', accent: 'bg-sky-700' },
  { label: 'NASA', url: 'https://www.nasa.gov', desc: 'Space & science', accent: 'bg-blue-700' },
  { label: 'Cars Guide', url: 'https://en.wikipedia.org/wiki/Android_Auto', desc: 'Android Auto info', accent: 'bg-emerald-700' },
  { label: 'Example', url: 'https://example.com', desc: 'Test page', accent: 'bg-teal-700' },
];

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export const RearStereoBrowser: React.FC<RearStereoBrowserProps> = ({ onOpenYouTube }) => {
  const [history, setHistory] = useState<string[]>(['stereo://home']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentUrl = history[historyIndex];

  const [addressInput, setAddressInput] = useState('');
  const [viewMode, setViewMode] = useState<'reader' | 'frame'>('reader');
  const [reloadTick, setReloadTick] = useState(0);

  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [readerData, setReaderData] = useState<ReaderPageData | null>(null);
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);

  const pushUrl = (target: string) => {
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), target]);
    setHistoryIndex((idx) => idx + 1);
  };

  const navigate = (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;
    setBlockedMessage(null);

    if (trimmed === 'stereo://home') {
      setAddressInput('');
      pushUrl('stereo://home');
      return;
    }

    if (trimmed === 'stereo://youtube' || isYouTubeDomain(trimmed)) {
      const ytId = parseYouTubeVideoId(trimmed);
      onOpenYouTube(ytId || undefined, ytId ? `https://www.youtube.com/watch?v=${ytId}` : undefined);
      return;
    }

    const ytDirectId = parseYouTubeVideoId(trimmed);
    if (ytDirectId && (trimmed.includes('youtu') || /^[a-zA-Z0-9_-]{11}$/.test(trimmed))) {
      onOpenYouTube(ytDirectId, `https://www.youtube.com/watch?v=${ytDirectId}`);
      return;
    }

    const classified = classifyNavigationInput(trimmed, 'google', '');
    if (classified.securityLevel === 'invalid' || classified.normalizedUrl === 'driveweb://blocked') {
      setBlockedMessage('Blocked unsafe link scheme. Only regular http and https websites are allowed.');
      return;
    }
    if (classified.securityLevel === 'ssl_error') {
      setBlockedMessage('This website failed certificate validation and cannot be opened safely.');
      return;
    }
    if (classified.isExternalIntent) {
      setBlockedMessage(`External app links (${classified.externalScheme || 'intent:'}) are blocked on the rear stereo browser.`);
      return;
    }

    if (classified.isSearchQuery) {
      const q = extractSearchQueryFromUrl(classified.normalizedUrl) || trimmed;
      setAddressInput(q);
      pushUrl(classified.normalizedUrl);
      return;
    }

    setAddressInput(classified.normalizedUrl);
    pushUrl(classified.normalizedUrl);
  };

  const activeSearchQuery = currentUrl.startsWith('http') ? extractSearchQueryFromUrl(currentUrl) : null;
  const isExternalPage = currentUrl.startsWith('http') && !activeSearchQuery;

  // Keep address bar synced on back/forward
  useEffect(() => {
    if (currentUrl === 'stereo://home') {
      setAddressInput('');
    } else if (activeSearchQuery) {
      setAddressInput(activeSearchQuery);
    } else {
      setAddressInput(currentUrl);
    }
  }, [currentUrl, activeSearchQuery]);

  // Fetch web search results
  useEffect(() => {
    if (!activeSearchQuery) {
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
        const data = (await res.json()) as { results?: SearchResultItem[]; error?: string };
        if (!res.ok) throw new Error(data.error || 'Search request failed.');
        setSearchResults((data.results ?? []).filter((r) => isSafeHttpUrl(r.url)));
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setSearchResults([]);
        setSearchError(err instanceof Error ? err.message : 'Unable to search right now.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearchLoading(false);
      });

    return () => controller.abort();
  }, [activeSearchQuery, reloadTick]);

  // Fetch SSRF-safe Reader View for external pages
  useEffect(() => {
    if (!isExternalPage) {
      setReaderData(null);
      setReaderError(null);
      setReaderLoading(false);
      return;
    }

    setViewMode('reader');
    const controller = new AbortController();
    setReaderLoading(true);
    setReaderError(null);

    fetch(`/api/fetch-page?url=${encodeURIComponent(currentUrl)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as ReaderPageData & { error?: string };
        if (!res.ok) throw new Error(data.error || 'Could not load this website.');
        setReaderData({
          ...data,
          links: (data.links ?? []).filter((l) => isSafeHttpUrl(l.url)),
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setReaderData(null);
        setReaderError(err instanceof Error ? err.message : 'Could not load this website.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setReaderLoading(false);
      });

    return () => controller.abort();
  }, [currentUrl, isExternalPage, reloadTick]);

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < history.length - 1;
  const safeExternalHref = isSafeHttpUrl(currentUrl) ? currentUrl : 'about:blank';

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950 text-slate-100">
      {/* Big Touch Stereo Browser Toolbar */}
      <div className="px-3 sm:px-5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap md:flex-nowrap items-center gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => canGoBack && setHistoryIndex((i) => i - 1)}
            disabled={!canGoBack}
            aria-label="Back"
            className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => canGoForward && setHistoryIndex((i) => i + 1)}
            disabled={!canGoForward}
            aria-label="Forward"
            className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-35 flex items-center justify-center transition-colors"
          >
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            aria-label="Reload page"
            className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => navigate('stereo://home')}
            aria-label="Browser home"
            className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors"
          >
            <Home className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(addressInput);
          }}
          className="flex-1 min-w-[200px] flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Globe
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="rear-browser-address" className="sr-only">
              Rear stereo browser address or search
            </label>
            <input
              id="rear-browser-address"
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              onFocus={(e) => e.target.select()}
              placeholder="Search the web or type a website (e.g. wikipedia.org)"
              className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] rounded-xl bg-slate-950 border border-slate-700 text-white text-sm placeholder:text-slate-400 outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Go
          </button>
        </form>

        {isExternalPage && (
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('reader')}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap ${
                  viewMode === 'reader' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Reader
              </button>
              <button
                type="button"
                onClick={() => setViewMode('frame')}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap ${
                  viewMode === 'frame' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Frame
              </button>
            </div>
            <a
              href={safeExternalHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open website in new browser tab"
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>

      {/* Blocked URL Notice */}
      {blockedMessage && (
        <div className="mx-4 sm:mx-6 mt-4 p-4 rounded-xl bg-red-950/60 border border-red-700/60 text-sm text-red-100 flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
          <span>{blockedMessage}</span>
        </div>
      )}

      {/* Main Browser Content Surface */}
      <div className="flex-1 overflow-auto">
        {currentUrl === 'stereo://home' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Rear Stereo Web Browser
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Tap a quick site below, search anything above, or paste a YouTube link to jump straight to video.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {QUICK_SITES.map((site) => (
                <button
                  key={site.label}
                  type="button"
                  onClick={() => navigate(site.url)}
                  className="p-4 min-h-[96px] rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 flex flex-col items-start justify-between text-left transition-colors"
                >
                  <div className={`w-9 h-9 rounded-xl ${site.accent} text-white flex items-center justify-center text-xs font-bold`}>
                    {site.label === 'YouTube' ? (
                      <Tv className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      site.label.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="w-full min-w-0 pt-2">
                    <div className="text-sm font-semibold text-white truncate">{site.label}</div>
                    <div className="text-xs text-slate-400 truncate">{site.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeSearchQuery && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Web search results</span>
                </div>
                <h2 className="text-xl font-bold truncate">{activeSearchQuery}</h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenYouTube()}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                <Tv className="w-4 h-4" aria-hidden="true" />
                <span>YouTube videos</span>
              </button>
            </div>

            {searchLoading && (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Searching...</span>
              </div>
            )}

            {!searchLoading && searchError && (
              <div className="p-4 rounded-xl bg-amber-950/50 border border-amber-700/60 text-sm text-amber-200">
                {searchError}
              </div>
            )}

            {!searchLoading && !searchError && searchResults.length === 0 && (
              <div className="py-8 text-sm text-slate-400">
                No results returned for &ldquo;{activeSearchQuery}&rdquo;. Try another phrase.
              </div>
            )}

            {!searchLoading && searchResults.length > 0 && (
              <div className="space-y-3">
                {searchResults.map((res, idx) => (
                  <article
                    key={`${res.url}-${idx}`}
                    className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-400">
                      <span className="truncate">{res.source}</span>
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-sans hover:text-white shrink-0"
                      >
                        <span>Open tab</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(res.url)}
                      className="text-left text-base font-semibold text-blue-400 hover:underline leading-snug block"
                    >
                      {res.title}
                    </button>
                    {res.snippet && (
                      <p className="text-sm text-slate-300 leading-relaxed">{res.snippet}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {isExternalPage && viewMode === 'reader' && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
            {readerLoading && (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Loading page preview...</span>
              </div>
            )}

            {!readerLoading && readerError && (
              <div className="p-5 rounded-2xl bg-amber-950/50 border border-amber-700/60 space-y-3">
                <div className="text-sm font-semibold text-amber-200">
                  Could not load Reader View
                </div>
                <p className="text-xs text-amber-100/80">{readerError}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('frame')}
                    className="px-4 py-2 min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium"
                  >
                    Try Live Frame
                  </button>
                  <a
                    href={safeExternalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
                  >
                    <span>Open in browser</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}

            {!readerLoading && readerData && (
              <article className="space-y-5">
                <header className="space-y-2 pb-4 border-b border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                    <span>{readerData.siteName}</span>
                    {readerData.xFrameBlocked && (
                      <span className="font-sans text-amber-400">
                        Site blocks frame embedding — showing Reader View
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold text-white leading-tight">
                    {readerData.title}
                  </h1>
                  {readerData.description && (
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {readerData.description}
                    </p>
                  )}
                </header>

                {readerData.paragraphs.length > 0 ? (
                  <div className="space-y-4 text-sm sm:text-base text-slate-200 leading-relaxed">
                    {readerData.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">
                    This site loads most content dynamically. Tap <strong>Frame</strong> or open it directly in a browser tab.
                  </p>
                )}

                {readerData.links.length > 0 && (
                  <section className="pt-5 border-t border-slate-800 space-y-3">
                    <h2 className="text-sm font-semibold text-white">Links on this page</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {readerData.links.map((link, idx) => (
                        <button
                          key={`${link.url}-${idx}`}
                          type="button"
                          onClick={() => navigate(link.url)}
                          className="p-3 min-h-[54px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left transition-colors"
                        >
                          <div className="text-xs font-semibold text-blue-400 truncate">
                            {link.title}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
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
        )}

        {isExternalPage && viewMode === 'frame' && (
          <iframe
            title={`Rear stereo browser view for ${currentUrl}`}
            src={safeExternalHref}
            sandbox="allow-scripts allow-forms allow-same-origin"
            referrerPolicy="no-referrer"
            className="w-full h-full min-h-[480px] bg-white border-0"
          />
        )}
      </div>
    </div>
  );
};
