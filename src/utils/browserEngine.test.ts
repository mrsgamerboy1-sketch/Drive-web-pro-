import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyNavigationInput,
  countSimulatedTrackersForUrl,
  detectMimeType,
  exportBookmarksToNetscapeHtml,
  extractSearchQueryFromUrl,
  formatBytes,
  formatDuration,
  getSearchEngineUrl,
  groupHistoryByDay,
  importBookmarksFromHtmlOrJson,
  isApprovedExternalIntent,
  isKnownTrackerDomain,
  isYouTubeDomain,
  parseYouTubeVideoId,
  pruneHistoryByRetention,
  rankFrequentSites,
} from './browserEngine';

test('classifyNavigationInput normalizes bare domains to HTTPS', () => {
  const res = classifyNavigationInput('developer.android.com/training/cars', 'google', '');
  assert.equal(res.normalizedUrl, 'https://developer.android.com/training/cars');
  assert.equal(res.securityLevel, 'secure');
  assert.equal(res.isSearchQuery, false);
});

test('classifyNavigationInput routes plain phrases to selected search engine', () => {
  const ddg = classifyNavigationInput('jetpack compose webview', 'duckduckgo', '');
  assert.equal(ddg.isSearchQuery, true);
  assert.equal(ddg.normalizedUrl, 'https://duckduckgo.com/?q=jetpack%20compose%20webview');

  const custom = getSearchEngineUrl('android auto', 'custom', 'https://kagi.com/search?q=%s');
  assert.equal(custom, 'https://kagi.com/search?q=android%20auto');
});

test('classifyNavigationInput blocks dangerous javascript/file/data schemes', () => {
  for (const dangerous of ['javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,<script>']) {
    const res = classifyNavigationInput(dangerous, 'google', '');
    assert.equal(res.securityLevel, 'invalid');
    assert.equal(res.normalizedUrl, 'driveweb://blocked');
  }
});

test('classifyNavigationInput detects SSL error hosts without bypassing', () => {
  const internalSsl = classifyNavigationInput('driveweb://ssl-error', 'google', '');
  assert.equal(internalSsl.securityLevel, 'ssl_error');
  const badSsl = classifyNavigationInput('https://expired.badssl.com', 'google', '');
  assert.equal(badSsl.securityLevel, 'ssl_error');
});

test('isApprovedExternalIntent allows safe intents and blocks unsafe ones', () => {
  assert.deepEqual(isApprovedExternalIntent('mailto:support@driveweb.app'), {
    safe: true,
    scheme: 'mailto:',
  });
  assert.deepEqual(isApprovedExternalIntent('tel:+15550100'), {
    safe: true,
    scheme: 'tel:',
  });
  assert.equal(isApprovedExternalIntent('intent://evil.example').safe, false);
});

test('tracker blocking respects toggle and matches tracker subdomains', () => {
  assert.equal(isKnownTrackerDomain('sub.doubleclick.net'), true);
  assert.equal(isKnownTrackerDomain('developer.android.com'), false);
  assert.equal(countSimulatedTrackersForUrl('driveweb://privacy-test', true), 7);
  assert.equal(countSimulatedTrackersForUrl('driveweb://privacy-test', false), 0);
});

test('MIME type detection and formatters work accurately', () => {
  assert.equal(detectMimeType('driveweb-pro.apk'), 'application/vnd.android.package-archive');
  assert.equal(detectMimeType('bookmarks.html'), 'text/html');
  assert.equal(detectMimeType('source.zip'), 'application/zip');
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(2048), '2.00 KB');
  assert.equal(formatBytes(5 * 1024 * 1024), '5.00 MB');
  assert.equal(formatDuration(125), '2:05');
});

test('history retention prunes expired items and groups by day', () => {
  const now = new Date(2026, 11, 23, 12, 0, 0).getTime();
  const yesterday = now - 24 * 60 * 60 * 1000;
  const old = now - 40 * 24 * 60 * 60 * 1000;
  const items = [
    { id: '1', title: 'Today Page', url: 'https://a.test', visitedAt: now, isSecure: true, trackersBlocked: 1 },
    { id: '2', title: 'Yesterday Page', url: 'https://b.test', visitedAt: yesterday, isSecure: true, trackersBlocked: 0 },
    { id: '3', title: 'Old Page', url: 'https://c.test', visitedAt: old, isSecure: true, trackersBlocked: 0 },
  ];
  const pruned = pruneHistoryByRetention(items, 30, now);
  assert.equal(pruned.length, 2);

  const grouped = groupHistoryByDay(pruned, now);
  assert.equal(grouped[0].label, 'Today');
  assert.equal(grouped[1].label, 'Yesterday');
});

test('bookmark Netscape HTML export and import round-trip preserves folders and URLs', () => {
  const folders = [{ id: 'f1', name: 'Android Dev', createdAt: 1700000000000 }];
  const bookmarks = [
    {
      id: 'b1',
      title: 'Car App Library & Guidelines',
      url: 'https://developer.android.com/training/cars?tab=templates&v=1',
      folderId: 'f1',
      createdAt: 1700000000000,
      visitCount: 4,
    },
  ];
  const html = exportBookmarksToNetscapeHtml(folders, bookmarks);
  const imported = importBookmarksFromHtmlOrJson(html, 'default');
  assert.deepEqual(imported.folders, ['Android Dev']);
  assert.equal(imported.bookmarks.length, 1);
  assert.equal(imported.bookmarks[0].title, 'Car App Library & Guidelines');
  assert.equal(
    imported.bookmarks[0].url,
    'https://developer.android.com/training/cars?tab=templates&v=1'
  );
});

test('rankFrequentSites orders by visit count descending', () => {
  const ranked = rankFrequentSites([
    { id: '1', title: 'Docs', url: 'driveweb://docs', visitedAt: 1, isSecure: true, trackersBlocked: 0 },
    { id: '2', title: 'News', url: 'driveweb://news', visitedAt: 2, isSecure: true, trackersBlocked: 0 },
    { id: '3', title: 'Docs', url: 'driveweb://docs', visitedAt: 3, isSecure: true, trackersBlocked: 0 },
    { id: '4', title: 'Home', url: 'driveweb://home', visitedAt: 4, isSecure: true, trackersBlocked: 0 },
  ]);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].url, 'driveweb://docs');
  assert.equal(ranked[0].visits, 2);
});

test('parseYouTubeVideoId extracts valid IDs and rejects invalid or unsafe inputs', () => {
  assert.equal(parseYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseYouTubeVideoId('https://m.youtube.com/watch?v=aqz-KE-bpKQ&t=12s'), 'aqz-KE-bpKQ');
  assert.equal(parseYouTubeVideoId('https://youtu.be/M7lc1UVf-VE?si=abc'), 'M7lc1UVf-VE');
  assert.equal(parseYouTubeVideoId('https://youtube.com/shorts/abcdefghijk'), 'abcdefghijk');
  assert.equal(parseYouTubeVideoId('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE'), 'M7lc1UVf-VE');
  assert.equal(parseYouTubeVideoId('M7lc1UVf-VE'), 'M7lc1UVf-VE');
  assert.equal(parseYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(parseYouTubeVideoId('https://example.com/watch?v=M7lc1UVf-VE'), null);
  assert.equal(parseYouTubeVideoId('too-short'), null);
  assert.equal(parseYouTubeVideoId(''), null);
});

test('isYouTubeDomain matches YouTube hosts only', () => {
  assert.equal(isYouTubeDomain('https://www.youtube.com/'), true);
  assert.equal(isYouTubeDomain('https://m.youtube.com/results?search_query=test'), true);
  assert.equal(isYouTubeDomain('https://youtu.be/M7lc1UVf-VE'), true);
  assert.equal(isYouTubeDomain('https://notyoutube.com/'), false);
  assert.equal(isYouTubeDomain('driveweb://youtube'), false);
});

test('extractSearchQueryFromUrl extracts q parameter from supported search engines', () => {
  assert.equal(
    extractSearchQueryFromUrl('https://www.google.com/search?q=android+auto+parked'),
    'android auto parked'
  );
  assert.equal(
    extractSearchQueryFromUrl('https://duckduckgo.com/?q=compose%20webview'),
    'compose webview'
  );
  assert.equal(
    extractSearchQueryFromUrl('https://search.brave.com/search?q=car+app+library'),
    'car app library'
  );
  assert.equal(
    extractSearchQueryFromUrl('https://www.bing.com/search?q=kotlin'),
    'kotlin'
  );
  assert.equal(extractSearchQueryFromUrl('https://example.com/search?q=ignored'), null);
  assert.equal(extractSearchQueryFromUrl('driveweb://home'), null);
});

