import {
  BookmarkFolder,
  BookmarkItem,
  HistoryItem,
  SearchEngineConfig,
  SearchEngineId,
  UrlClassification,
} from '../types';

export const SEARCH_ENGINES: SearchEngineConfig[] = [
  {
    id: 'google',
    name: 'Google',
    urlTemplate: 'https://www.google.com/search?q=%s',
    domain: 'google.com',
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    urlTemplate: 'https://duckduckgo.com/?q=%s',
    domain: 'duckduckgo.com',
  },
  {
    id: 'brave',
    name: 'Brave Search',
    urlTemplate: 'https://search.brave.com/search?q=%s',
    domain: 'search.brave.com',
  },
  {
    id: 'bing',
    name: 'Bing',
    urlTemplate: 'https://www.bing.com/search?q=%s',
    domain: 'bing.com',
  },
  {
    id: 'ecosia',
    name: 'Ecosia',
    urlTemplate: 'https://www.ecosia.org/search?q=%s',
    domain: 'ecosia.org',
  },
];

export const KNOWN_TRACKER_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'google-analytics.com',
  'analytics.example',
  'pixel.adtrack.test',
  'scorecardresearch.com',
  'facebook.net',
  'taboola.com',
  'outbrain.com',
  'adsrvr.org',
];

const SAFE_EXTERNAL_SCHEMES = new Set(['mailto:', 'tel:', 'geo:', 'sms:', 'market:']);
const BLOCKED_DANGEROUS_SCHEMES = new Set(['javascript:', 'vbscript:', 'data:', 'file:', 'content:']);

export function getSearchEngineUrl(
  query: string,
  engineId: SearchEngineId,
  customTemplate: string
): string {
  const encoded = encodeURIComponent(query.trim());
  if (engineId === 'custom' && customTemplate.includes('%s')) {
    return customTemplate.replace('%s', encoded);
  }
  const found = SEARCH_ENGINES.find((e) => e.id === engineId) ?? SEARCH_ENGINES[0];
  return found.urlTemplate.replace('%s', encoded);
}

export function classifyNavigationInput(
  rawInput: string,
  engineId: SearchEngineId,
  customTemplate: string
): UrlClassification {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      normalizedUrl: 'driveweb://home',
      hostname: 'home',
      protocol: 'driveweb:',
      securityLevel: 'internal',
      isSearchQuery: false,
      isExternalIntent: false,
    };
  }

  const lower = trimmed.toLowerCase();

  // Explicitly block dangerous inline execution schemes
  for (const scheme of BLOCKED_DANGEROUS_SCHEMES) {
    if (lower.startsWith(scheme)) {
      return {
        normalizedUrl: 'driveweb://blocked',
        hostname: 'blocked',
        protocol: scheme,
        securityLevel: 'invalid',
        isSearchQuery: false,
        isExternalIntent: false,
      };
    }
  }

  // Handle approved external Android intents safely
  for (const scheme of SAFE_EXTERNAL_SCHEMES) {
    if (lower.startsWith(scheme)) {
      return {
        normalizedUrl: trimmed,
        hostname: scheme.replace(':', ''),
        protocol: scheme,
        securityLevel: 'external',
        isSearchQuery: false,
        isExternalIntent: true,
        externalScheme: scheme,
      };
    }
  }

  // Fix properly without casting trick
  if (lower.startsWith('driveweb://')) {
    const host = lower.replace('driveweb://', '').split('/')[0].split('?')[0] || 'home';
    return {
      normalizedUrl: `driveweb://${host}`,
      hostname: host,
      protocol: 'driveweb:',
      securityLevel: host === 'ssl-error' ? 'ssl_error' : 'internal',
      isSearchQuery: false,
      isExternalIntent: false,
    };
  }

  // Check if input looks like a URL
  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const looksLikeDomain =
    !trimmed.includes(' ') &&
    /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i.test(trimmed);
  const isLocalhost = !trimmed.includes(' ') && /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(trimmed);

  if (hasProtocol || looksLikeDomain || isLocalhost) {
    const candidate = hasProtocol
      ? trimmed
      : isLocalhost
      ? `http://${trimmed}`
      : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      const isSslErrorHost =
        parsed.hostname === 'expired.badssl.com' ||
        parsed.hostname === 'self-signed.badssl.com' ||
        parsed.hostname === 'wrong.host.badssl.com' ||
        parsed.hostname === 'untrusted-root.badssl.com';
      return {
        normalizedUrl: parsed.toString(),
        hostname: parsed.hostname,
        protocol: parsed.protocol,
        securityLevel: isSslErrorHost
          ? 'ssl_error'
          : parsed.protocol === 'https:'
          ? 'secure'
          : 'insecure',
        isSearchQuery: false,
        isExternalIntent: false,
      };
    } catch {
      return {
        normalizedUrl: getSearchEngineUrl(trimmed, engineId, customTemplate),
        hostname: 'search',
        protocol: 'https:',
        securityLevel: 'secure',
        isSearchQuery: true,
        isExternalIntent: false,
      };
    }
  }

  // Otherwise route to selected search engine
  const searchUrl = getSearchEngineUrl(trimmed, engineId, customTemplate);
  let hostname = 'google.com';
  try {
    hostname = new URL(searchUrl).hostname;
  } catch {
    hostname = 'search';
  }
  return {
    normalizedUrl: searchUrl,
    hostname,
    protocol: 'https:',
    securityLevel: 'secure',
    isSearchQuery: true,
    isExternalIntent: false,
  };
}

export function isApprovedExternalIntent(url: string): { safe: boolean; scheme: string } {
  const trimmed = url.trim().toLowerCase();
  for (const scheme of SAFE_EXTERNAL_SCHEMES) {
    if (trimmed.startsWith(scheme)) {
      return { safe: true, scheme };
    }
  }
  return { safe: false, scheme: trimmed.split(':')[0] + ':' };
}

export function countSimulatedTrackersForUrl(url: string, trackerBlocking: boolean): number {
  if (!trackerBlocking) return 0;
  const lower = url.toLowerCase();
  if (lower.startsWith('driveweb://privacy-test')) return 7;
  if (lower.startsWith('driveweb://news')) return 4;
  if (lower.startsWith('driveweb://media')) return 2;
  if (lower.startsWith('driveweb://docs')) return 0;
  if (lower.startsWith('driveweb://home')) return 0;
  if (lower.includes('google.com/search')) return 2;
  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    // Deterministic lightweight tracker count based on hostname hash
    let hash = 0;
    for (let i = 0; i < lower.length; i++) {
      hash = (hash * 31 + lower.charCodeAt(i)) % 997;
    }
    return 1 + (hash % 5);
  }
  return 0;
}

export function isKnownTrackerDomain(hostname: string): boolean {
  const clean = hostname.toLowerCase().replace(/^www\./, '');
  return KNOWN_TRACKER_DOMAINS.some((t) => clean === t || clean.endsWith(`.${t}`));
}

export function getDisplayTitleForUrl(url: string): string {
  if (url === 'driveweb://home') return 'New Tab';
  if (url === 'driveweb://youtube') return 'YouTube (Parked Mode)';
  if (url === 'driveweb://news') return 'Mobility & Tech Digest';
  if (url === 'driveweb://media') return 'HTML5 Media Player';
  if (url === 'driveweb://docs') return 'Android Auto Docs';
  if (url === 'driveweb://privacy-test') return 'Privacy Audit Lab';
  if (url === 'driveweb://ssl-error') return 'Certificate Validation Error';
  if (url === 'driveweb://blocked') return 'Blocked Unsafe Scheme';
  if (url === 'driveweb://downloads-lab') return 'Sample File Downloads';
  try {
    const parsed = new URL(url);
    const q = parsed.searchParams.get('q');
    if (q) return `${q} — Search`;
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function extractOrigin(url: string): string {
  if (url.startsWith('driveweb://')) return url;
  try {
    const parsed = new URL(url);
    return parsed.origin;
  } catch {
    return url;
  }
}

export function detectMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    json: 'application/json',
    html: 'text/html',
    htm: 'text/html',
    txt: 'text/plain',
    md: 'text/markdown',
    csv: 'text/csv',
    zip: 'application/zip',
    apk: 'application/vnd.android.package-archive',
    aab: 'application/octet-stream',
    kt: 'text/x-kotlin',
    wav: 'audio/wav',
    mp3: 'audio/mpeg',
    mp4: 'video/mp4',
    webm: 'video/webm',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    svg: 'image/svg+xml',
  };
  return map[ext] ?? 'application/octet-stream';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${idx === 0 ? value : value.toFixed(value >= 10 ? 1 : 2)} ${units[idx]}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function pruneHistoryByRetention(
  history: HistoryItem[],
  retentionDays: number,
  nowMs: number = Date.now()
): HistoryItem[] {
  const cutoff = nowMs - retentionDays * 24 * 60 * 60 * 1000;
  return history.filter((entry) => entry.visitedAt >= cutoff);
}

export function groupHistoryByDay(
  history: HistoryItem[],
  nowMs: number = Date.now()
): Array<{ label: string; items: HistoryItem[] }> {
  const startOfDay = (ts: number) => {
    const d = new Date(ts);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const today = startOfDay(nowMs);
  const yesterday = today - 24 * 60 * 60 * 1000;

  const groups = new Map<string, HistoryItem[]>();
  const sorted = [...history].sort((a, b) => b.visitedAt - a.visitedAt);

  for (const item of sorted) {
    const itemDay = startOfDay(item.visitedAt);
    let label = 'Earlier';
    if (itemDay === today) {
      label = 'Today';
    } else if (itemDay === yesterday) {
      label = 'Yesterday';
    } else {
      label = new Date(item.visitedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
    const existing = groups.get(label) ?? [];
    existing.push(item);
    groups.set(label, existing);
  }

  return Array.from(groups.entries()).map(([label, items]) => ({ label, items }));
}

export function exportBookmarksToNetscapeHtml(
  folders: BookmarkFolder[],
  bookmarks: BookmarkItem[]
): string {
  const escape = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const lines: string[] = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>DriveWeb Pro Bookmarks</TITLE>',
    '<H1>Bookmarks</H1>',
    '<DL><p>',
  ];

  for (const folder of folders) {
    lines.push(`  <DT><H3>${escape(folder.name)}</H3>`);
    lines.push('  <DL><p>');
    const items = bookmarks.filter((b) => b.folderId === folder.id);
    for (const item of items) {
      const unix = Math.floor(item.createdAt / 1000);
      lines.push(
        `    <DT><A HREF="${escape(item.url)}" ADD_DATE="${unix}">${escape(item.title)}</A>`
      );
    }
    lines.push('  </DL><p>');
  }

  lines.push('</DL><p>');
  return lines.join('\n');
}

export function importBookmarksFromHtmlOrJson(
  raw: string,
  defaultFolderId: string
): { folders: string[]; bookmarks: Array<{ title: string; url: string; folderName: string }> } {
  const trimmed = raw.trim();
  if (!trimmed) return { folders: [], bookmarks: [] };

  // JSON format
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [];
      const bookmarks: Array<{ title: string; url: string; folderName: string }> = [];
      const folderSet = new Set<string>();
      for (const entry of list) {
        if (entry && typeof entry.url === 'string' && typeof entry.title === 'string') {
          const safe = entry.url.trim();
          if (safe.startsWith('https://') || safe.startsWith('http://') || safe.startsWith('driveweb://')) {
            const folderName = typeof entry.folderName === 'string' && entry.folderName.trim()
              ? entry.folderName.trim()
              : 'Imported';
            folderSet.add(folderName);
            bookmarks.push({ title: entry.title.trim(), url: safe, folderName });
          }
        }
      }
      return { folders: Array.from(folderSet), bookmarks };
    } catch {
      return { folders: [], bookmarks: [] };
    }
  }

  // Netscape HTML parser (regex-based so it runs cleanly in both browser & Node unit tests)
  const folders: string[] = [];
  const bookmarks: Array<{ title: string; url: string; folderName: string }> = [];
  const folderSet = new Set<string>();
  let currentFolder = defaultFolderId ? 'Imported' : 'Imported';

  const lines = trimmed.split(/\r?\n/);
  for (const line of lines) {
    const h3Match = line.match(/<H3[^>]*>([^<]+)<\/H3>/i);
    if (h3Match) {
      currentFolder = decodeHtmlEntities(h3Match[1].trim());
      if (!folderSet.has(currentFolder)) {
        folderSet.add(currentFolder);
        folders.push(currentFolder);
      }
      continue;
    }
    const aMatch = line.match(/<A[^>]*HREF="([^"]+)"[^>]*>([^<]+)<\/A>/i);
    if (aMatch) {
      const url = decodeHtmlEntities(aMatch[1].trim());
      const title = decodeHtmlEntities(aMatch[2].trim());
      if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('driveweb://')) {
        if (!folderSet.has(currentFolder)) {
          folderSet.add(currentFolder);
          folders.push(currentFolder);
        }
        bookmarks.push({ title, url, folderName: currentFolder });
      }
    }
  }

  return { folders, bookmarks };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

export function rankFrequentSites(
  history: HistoryItem[],
  limit = 6
): Array<{ url: string; hostname: string; title: string; visits: number }> {
  const counts = new Map<string, { url: string; hostname: string; title: string; visits: number }>();
  for (const entry of history) {
    if (entry.url === 'driveweb://home' || entry.url === 'driveweb://blocked') continue;
    const key = entry.url;
    const prev = counts.get(key);
    if (prev) {
      prev.visits += 1;
    } else {
      let hostname = entry.url;
      try {
        hostname = entry.url.startsWith('driveweb://')
          ? entry.url.replace('driveweb://', '')
          : new URL(entry.url).hostname.replace(/^www\./, '');
      } catch {
        hostname = entry.url;
      }
      counts.set(key, {
        url: entry.url,
        hostname,
        title: entry.title,
        visits: 1,
      });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.visits - a.visits)
    .slice(0, limit);
}

const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export function parseYouTubeVideoId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  if (YT_ID_REGEX.test(trimmed)) return trimmed;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      return YT_ID_REGEX.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v && YT_ID_REGEX.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return YT_ID_REGEX.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isYouTubeDomain(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    return host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com';
  } catch {
    return false;
  }
}

export function extractSearchQueryFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const isSearchHost =
      host.includes('google.') ||
      host.includes('duckduckgo.com') ||
      host.includes('search.brave.com') ||
      host.includes('bing.com') ||
      host.includes('ecosia.org');
    if (!isSearchHost) return null;
    const q = parsed.searchParams.get('q');
    return q && q.trim() ? q.trim() : null;
  } catch {
    return null;
  }
}

