import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const MAX_RESPONSE_BYTES = 1_500_000; // 1.5 MB limit
const FETCH_TIMEOUT_MS = 7000;
const USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 DriveWebPro/1.0';

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe80:')) return true; // link-local
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are allowed.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Private or local hostnames are blocked.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Private IP addresses are blocked.');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0) {
    throw new Error('Could not resolve hostname.');
  }
  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('Resolved address is private or reserved.');
    }
  }
  return parsed;
}

async function safeFetchText(
  initialUrl: string,
  maxRedirects = 3
): Promise<{ finalUrl: string; text: string; contentType: string; xFrameBlocked: boolean }> {
  let currentUrl = initialUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const safeUrl = await assertSafePublicUrl(currentUrl);
    const res = await fetch(safeUrl.toString(), {
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,text/plain,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.8',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new Error('Redirect without location header.');
      currentUrl = new URL(location, safeUrl).toString();
      continue;
    }

    if (!res.ok) {
      throw new Error(`Remote site returned HTTP ${res.status}`);
    }

    const xfo = (res.headers.get('x-frame-options') || '').toLowerCase();
    const csp = (res.headers.get('content-security-policy') || '').toLowerCase();
    const xFrameBlocked =
      xfo.includes('deny') || xfo.includes('sameorigin') || csp.includes('frame-ancestors');
    const contentType = res.headers.get('content-type') || 'text/plain';

    // Stream with hard byte cap
    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > MAX_RESPONSE_BYTES) {
            chunks.push(value.subarray(0, Math.max(0, value.byteLength - (total - MAX_RESPONSE_BYTES))));
            reader.cancel().catch(() => {});
            break;
          }
          chunks.push(value);
        }
      }
    }
    const merged = new Uint8Array(chunks.reduce((s, c) => s + c.byteLength, 0));
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    return {
      finalUrl: safeUrl.toString(),
      text: new TextDecoder('utf-8', { fatal: false }).decode(merged),
      contentType,
      xFrameBlocked,
    };
  }
  throw new Error('Too many redirects.');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function extractReaderContent(html: string, baseUrl: string) {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const titleMatch = cleaned.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitle = cleaned.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  const metaDesc =
    cleaned.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    cleaned.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
  const siteName = cleaned.match(/<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']+)["']/i);

  const paragraphs: string[] = [];
  const pRegex = /<(?:p|h1|h2|h3|li|blockquote)[^>]*>([\s\S]*?)<\/(?:p|h1|h2|h3|li|blockquote)>/gi;
  let match: RegExpExecArray | null;
  const seenText = new Set<string>();
  while ((match = pRegex.exec(cleaned)) !== null && paragraphs.length < 36) {
    const text = stripTags(match[1]);
    if (text.length < 28) continue;
    const key = text.slice(0, 80).toLowerCase();
    if (seenText.has(key)) continue;
    seenText.add(key);
    paragraphs.push(text.slice(0, 600));
  }

  const links: Array<{ title: string; url: string }> = [];
  const seenLinks = new Set<string>();
  const aRegex = /<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  while ((match = aRegex.exec(cleaned)) !== null && links.length < 18) {
    const rawHref = decodeHtmlEntities(match[1].trim());
    const text = stripTags(match[2]).slice(0, 120);
    if (!text || text.length < 3) continue;
    try {
      const resolved = new URL(rawHref, baseUrl);
      if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') continue;
      const hrefStr = resolved.toString();
      if (seenLinks.has(hrefStr)) continue;
      seenLinks.add(hrefStr);
      links.push({ title: text, url: hrefStr });
    } catch {
      continue;
    }
  }

  return {
    title: stripTags(ogTitle?.[1] || titleMatch?.[1] || new URL(baseUrl).hostname),
    description: stripTags(metaDesc?.[1] || ''),
    siteName: stripTags(siteName?.[1] || new URL(baseUrl).hostname.replace(/^www\./, '')),
    paragraphs,
    links,
  };
}

function extractYouTubeIdServer(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.replace('/', '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
  videoId?: string | null;
}

async function searchDuckDuckGoHtml(query: string): Promise<SearchResultItem[]> {
  const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const res = await fetch(ddgUrl, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html',
    },
  });
  if (!res.ok || res.status === 202) return [];
  const html = await res.text();
  if (/anomaly|captcha|challenge-form/i.test(html.slice(0, 4000))) return [];
  const results: SearchResultItem[] = [];

  const blockRegex = /<div class="result__body">([\s\S]*?)<\/div>\s*<\/div>/gi;
  let block: RegExpExecArray | null;
  while ((block = blockRegex.exec(html)) !== null && results.length < 12) {
    const inner = block[1];
    const linkMatch = inner.match(/class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch) continue;
    let href = decodeHtmlEntities(linkMatch[1]);
    if (href.startsWith('//')) href = `https:${href}`;
    try {
      const parsed = new URL(href);
      if (parsed.hostname.includes('duckduckgo.com') && parsed.searchParams.get('uddg')) {
        href = decodeURIComponent(parsed.searchParams.get('uddg') || '');
      }
      const finalUrl = new URL(href);
      if (finalUrl.protocol !== 'https:' && finalUrl.protocol !== 'http:') continue;
      const snippetMatch = inner.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/i);
      const urlStr = finalUrl.toString();
      results.push({
        title: stripTags(linkMatch[2]),
        url: urlStr,
        snippet: snippetMatch ? stripTags(snippetMatch[1]) : '',
        source: finalUrl.hostname.replace(/^www\./, ''),
        videoId: extractYouTubeIdServer(urlStr),
      });
    } catch {
      continue;
    }
  }
  return results;
}

async function searchYouTubeDirect(query: string): Promise<SearchResultItem[]> {
  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
  const res = await fetch(ytUrl, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  if (!res.ok) return [];
  const html = await res.text();
  const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!match) return [];

  try {
    const data = JSON.parse(match[1]) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: {
                      videoId?: string;
                      title?: { runs?: Array<{ text?: string }>; simpleText?: string };
                      ownerText?: { runs?: Array<{ text?: string }> };
                      lengthText?: { simpleText?: string };
                    };
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const sections =
      data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
        ?.contents ?? [];
    const results: SearchResultItem[] = [];
    const seen = new Set<string>();

    for (const section of sections) {
      const items = section.itemSectionRenderer?.contents ?? [];
      for (const entry of items) {
        const video = entry.videoRenderer;
        const videoId = video?.videoId ?? '';
        if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId) || seen.has(videoId)) continue;
        seen.add(videoId);

        const title = (
          video?.title?.runs?.map((r) => r.text ?? '').join('') ||
          video?.title?.simpleText ||
          ''
        )
          .trim()
          .slice(0, 180);
        if (!title) continue;

        const channel = (video?.ownerText?.runs?.map((r) => r.text ?? '').join('') || '').trim();
        const duration = (video?.lengthText?.simpleText || '').trim();
        const snippet = [channel, duration].filter(Boolean).join(' · ');

        results.push({
          title,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          snippet,
          source: 'youtube.com',
          videoId,
        });
        if (results.length >= 10) return results;
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function searchWikipediaFallback(query: string): Promise<SearchResultItem[]> {
  const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&format=json&srlimit=8`;
  const res = await fetch(apiUrl, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { 'User-Agent': 'DriveWebPro/1.0 (https://driveweb.local)' },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: { search?: Array<{ title: string; snippet: string }> };
  };
  return (data.query?.search ?? []).map((item) => ({
    title: item.title,
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/\s+/g, '_'))}`,
    snippet: stripTags(item.snippet),
    source: 'en.wikipedia.org',
  }));
}

const app = express();
app.disable('x-powered-by');

app.get('/api/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const mode = req.query.mode === 'youtube' ? 'youtube' : 'web';
  if (!q || q.length > 200) {
    res.status(400).json({ error: 'Please provide a search query.' });
    return;
  }

  try {
    let results: SearchResultItem[] = [];
    if (mode === 'youtube') {
      results = await searchYouTubeDirect(q);
    } else {
      results = await searchDuckDuckGoHtml(q);
      if (results.length === 0) {
        results = await searchWikipediaFallback(q);
      }
    }
    res.json({ query: q, mode, results });
  } catch (err) {
    try {
      const fallback = mode === 'web' ? await searchWikipediaFallback(q) : [];
      res.json({ query: q, mode, results: fallback });
    } catch {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Search failed temporarily.',
        results: [],
      });
    }
  }
});

app.get('/api/fetch-page', async (req, res) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!rawUrl || rawUrl.length > 2000) {
    res.status(400).json({ error: 'Please provide a valid http or https URL.' });
    return;
  }

  try {
    const fetched = await safeFetchText(rawUrl);
    if (fetched.contentType.includes('text/html') || fetched.contentType.includes('application/xhtml')) {
      const reader = extractReaderContent(fetched.text, fetched.finalUrl);
      res.json({
        url: rawUrl,
        finalUrl: fetched.finalUrl,
        xFrameBlocked: fetched.xFrameBlocked,
        contentType: fetched.contentType,
        ...reader,
      });
      return;
    }

    res.json({
      url: rawUrl,
      finalUrl: fetched.finalUrl,
      xFrameBlocked: fetched.xFrameBlocked,
      contentType: fetched.contentType,
      title: new URL(fetched.finalUrl).hostname,
      description: '',
      siteName: new URL(fetched.finalUrl).hostname,
      paragraphs: [fetched.text.slice(0, 4000)],
      links: [],
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Could not load this website.',
    });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DriveWeb Pro listening on http://localhost:${PORT}`);
  });
}

startServer();
