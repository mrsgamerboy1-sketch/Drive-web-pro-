import {
  BookmarkFolder,
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  DownloadItem,
  HistoryItem,
  HomeShortcut,
  PrivacyMetrics,
  SitePermissionRecord,
  TabGroup,
} from '../types';

export const ASSETS = {
  wallpaperAlpine: '/src/assets/images/wallpaper_alpine_dusk_1798019052513.jpg',
  wallpaperCoastal: '/src/assets/images/wallpaper_coastal_dawn_1798019053941.jpg',
  mediaCover: '/src/assets/images/media_cover_drive_1798019053615.jpg',
  appEmblem: '/src/assets/images/app_mark_emblem_1798019053430.jpg',
};

const now = Date.now();
const hour = 60 * 60 * 1000;
const day = 24 * hour;

export const DEFAULT_SETTINGS: BrowserSettings = {
  defaultSearchEngine: 'google',
  customSearchTemplate: 'https://search.example.com/search?q=%s',
  homepageUrl: 'driveweb://home',
  defaultViewMode: 'desktop',
  themeMode: 'light',
  colorPalette: 'cobalt',
  textSizePercent: 100,
  javaScriptEnabled: true,
  cookiePolicy: 'block_third_party',
  blockPopups: true,
  trackerBlocking: true,
  contentFiltering: true,
  downloadsDirectory: 'Download/DriveWebPro',
  historyRetentionDays: 30,
  downloadBehavior: 'ask',
  startupBehavior: 'homepage',
  wallpaper: 'coastal',
  autoSuspendIdleTabs: true,
  onboardingComplete: false,
};

export const INITIAL_TAB_GROUPS: TabGroup[] = [
  { id: 'grp-dev', name: 'Android Dev', color: 'cobalt', collapsed: false },
  { id: 'grp-media', name: 'Media & Audio', color: 'teal', collapsed: false },
];

export const INITIAL_TABS: BrowserTab[] = [
  {
    id: 'tab-1',
    url: 'driveweb://home',
    title: 'New Tab',
    isPrivate: false,
    groupId: null,
    historyStack: ['driveweb://home'],
    historyIndex: 0,
    isLoading: false,
    progress: 100,
    isSuspended: false,
    lastActiveAt: now,
    zoom: 100,
    viewMode: 'mobile',
    blockedTrackersOnPage: 0,
    popupAttemptsBlocked: 0,
    scrollY: 0,
    createdAt: now - 3 * hour,
  },
  {
    id: 'tab-2',
    url: 'driveweb://docs',
    title: 'Android Auto Docs',
    isPrivate: false,
    groupId: 'grp-dev',
    historyStack: ['driveweb://home', 'driveweb://docs'],
    historyIndex: 1,
    isLoading: false,
    progress: 100,
    isSuspended: false,
    lastActiveAt: now - 20 * 60 * 1000,
    zoom: 100,
    viewMode: 'desktop',
    blockedTrackersOnPage: 0,
    popupAttemptsBlocked: 0,
    scrollY: 0,
    createdAt: now - 2 * hour,
  },
  {
    id: 'tab-3',
    url: 'driveweb://media',
    title: 'HTML5 Media Player',
    isPrivate: false,
    groupId: 'grp-media',
    historyStack: ['driveweb://media'],
    historyIndex: 0,
    isLoading: false,
    progress: 100,
    isSuspended: false,
    lastActiveAt: now - 45 * 60 * 1000,
    zoom: 100,
    viewMode: 'mobile',
    blockedTrackersOnPage: 2,
    popupAttemptsBlocked: 0,
    scrollY: 0,
    createdAt: now - hour,
  },
];

export const INITIAL_SHORTCUTS: HomeShortcut[] = [
  { id: 'sc-yt', title: 'YouTube', url: 'driveweb://youtube', monogram: 'YT', accent: 'amber' },
  { id: 'sc-1', title: 'Auto Docs', url: 'driveweb://docs', monogram: 'AA', accent: 'cobalt' },
  { id: 'sc-2', title: 'Media Lab', url: 'driveweb://media', monogram: 'AV', accent: 'teal' },
  { id: 'sc-3', title: 'Tech Digest', url: 'driveweb://news', monogram: 'TD', accent: 'forest' },
  { id: 'sc-4', title: 'Privacy Lab', url: 'driveweb://privacy-test', monogram: 'PL', accent: 'amber' },
  { id: 'sc-5', title: 'Downloads Lab', url: 'driveweb://downloads-lab', monogram: 'DL', accent: 'cobalt' },
];

export const INITIAL_FOLDERS: BookmarkFolder[] = [
  { id: 'fld-general', name: 'General', createdAt: now - 10 * day },
  { id: 'fld-android', name: 'Android Development', createdAt: now - 8 * day },
  { id: 'fld-security', name: 'Security & Testing', createdAt: now - 5 * day },
];

export const INITIAL_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-1',
    title: 'Android Auto Car App Library Guidelines',
    url: 'driveweb://docs',
    folderId: 'fld-android',
    createdAt: now - 7 * day,
    visitCount: 9,
  },
  {
    id: 'bm-2',
    title: 'Mobility & Tech Digest',
    url: 'driveweb://news',
    folderId: 'fld-general',
    createdAt: now - 6 * day,
    visitCount: 5,
  },
  {
    id: 'bm-3',
    title: 'HTML5 Media & Audio Player',
    url: 'driveweb://media',
    folderId: 'fld-general',
    createdAt: now - 4 * day,
    visitCount: 7,
  },
  {
    id: 'bm-4',
    title: 'Privacy Audit & Tracker Blocking Test',
    url: 'driveweb://privacy-test',
    folderId: 'fld-security',
    createdAt: now - 3 * day,
    visitCount: 4,
  },
  {
    id: 'bm-5',
    title: 'Android Developers — WebView Security',
    url: 'https://developer.android.com/develop/ui/views/layout/webapps/managing-webview',
    folderId: 'fld-android',
    createdAt: now - 2 * day,
    visitCount: 3,
  },
  {
    id: 'bm-6',
    title: 'AndroidX Car App API Reference',
    url: 'https://developer.android.com/reference/androidx/car/app/package-summary',
    folderId: 'fld-android',
    createdAt: now - day,
    visitCount: 2,
  },
];

export const INITIAL_HISTORY: HistoryItem[] = [
  {
    id: 'his-1',
    title: 'Android Auto Docs',
    url: 'driveweb://docs',
    visitedAt: now - 18 * 60 * 1000,
    isSecure: true,
    trackersBlocked: 0,
  },
  {
    id: 'his-2',
    title: 'HTML5 Media Player',
    url: 'driveweb://media',
    visitedAt: now - 45 * 60 * 1000,
    isSecure: true,
    trackersBlocked: 2,
  },
  {
    id: 'his-3',
    title: 'Mobility & Tech Digest',
    url: 'driveweb://news',
    visitedAt: now - 2 * hour,
    isSecure: true,
    trackersBlocked: 4,
  },
  {
    id: 'his-4',
    title: 'Privacy Audit Lab',
    url: 'driveweb://privacy-test',
    visitedAt: now - day - 2 * hour,
    isSecure: true,
    trackersBlocked: 7,
  },
  {
    id: 'his-5',
    title: 'Android Auto Docs',
    url: 'driveweb://docs',
    visitedAt: now - day - 5 * hour,
    isSecure: true,
    trackersBlocked: 0,
  },
  {
    id: 'his-6',
    title: 'Sample File Downloads',
    url: 'driveweb://downloads-lab',
    visitedAt: now - 3 * day,
    isSecure: true,
    trackersBlocked: 0,
  },
];

export const INITIAL_DOWNLOADS: DownloadItem[] = [
  {
    id: 'dl-1',
    filename: 'driveweb-security-checklist.txt',
    url: 'driveweb://downloads-lab/driveweb-security-checklist.txt',
    mimeType: 'text/plain',
    sizeBytes: 1248,
    downloadedBytes: 1248,
    status: 'completed',
    createdAt: now - 2 * hour,
    completedAt: now - 2 * hour + 1800,
    payloadKind: 'text',
    payloadContent: [
      'DriveWeb Pro — Android WebView Security Checklist',
      '=================================================',
      '1. Never call handler.proceed() inside onReceivedSslError.',
      '2. Keep allowFileAccess = false and allowContentAccess = false.',
      '3. Keep allowUniversalAccessFromFileURLs = false.',
      '4. Enable safeBrowsingEnabled = true on API 26+.',
      '5. Validate external schemes (mailto:, tel:, geo:) before startActivity.',
      '6. Avoid unrestricted @JavascriptInterface bridges on untrusted origins.',
      '7. Partition private browsing storage and clear cookies/cache on exit.',
    ].join('\n'),
  },
  {
    id: 'dl-2',
    filename: 'car-app-compliance-matrix.json',
    url: 'driveweb://downloads-lab/car-app-compliance-matrix.json',
    mimeType: 'application/json',
    sizeBytes: 984,
    downloadedBytes: 984,
    status: 'completed',
    createdAt: now - day,
    completedAt: now - day + 2200,
    payloadKind: 'json',
    payloadContent: JSON.stringify(
      {
        app: 'DriveWeb Pro',
        androidAutoPolicy: 'Official Android for Cars App Library only',
        approvedTemplates: ['PaneTemplate', 'ListTemplate', 'GridTemplate', 'MessageTemplate', 'MediaPlaybackTemplate'],
        restrictedCapabilities: [
          'Arbitrary WebView browsing on dashboard',
          'Unrestricted YouTube / video playback while driving',
          'Free-form text keyboard entry while vehicle is moving',
        ],
        recommendedAlternatives: [
          'MediaBrowserServiceCompat for audio playback',
          'Parked-only readouts with safe handoff to phone',
          'Voice-assisted search and distraction-minimized lists',
        ],
      },
      null,
      2
    ),
  },
];

export const INITIAL_PERMISSIONS: SitePermissionRecord[] = [
  {
    origin: 'driveweb://media',
    permissions: {
      camera: 'block',
      microphone: 'ask',
      location: 'block',
      notifications: 'allow',
      storage: 'allow',
    },
    updatedAt: now - 2 * day,
  },
  {
    origin: 'https://developer.android.com',
    permissions: {
      camera: 'block',
      microphone: 'block',
      location: 'block',
      notifications: 'ask',
      storage: 'allow',
    },
    updatedAt: now - day,
  },
  {
    origin: 'driveweb://privacy-test',
    permissions: {
      camera: 'block',
      microphone: 'block',
      location: 'block',
      notifications: 'block',
      storage: 'ask',
    },
    updatedAt: now - 4 * hour,
  },
];

export const INITIAL_PRIVACY_METRICS: PrivacyMetrics = {
  totalTrackersBlocked: 13,
  totalPopupsBlocked: 2,
  sslErrorsRefused: 1,
  cookiesClearedCount: 24,
  lastClearedAt: now - 2 * day,
};

export const BUILT_IN_ARTICLES = [
  {
    id: 'art-1',
    category: 'Android for Cars',
    date: 'December 2026',
    readTime: '4 min read',
    title: 'Why Android Auto enforces templated screens instead of full browsers',
    excerpt:
      'Google’s Car App Quality guidelines restrict arbitrary WebView rendering on vehicle displays to keep glance durations under safe thresholds. Learn how apps pair MediaBrowserServiceCompat and approved Car App Library templates with phone handoff.',
  },
  {
    id: 'art-2',
    category: 'Security',
    date: 'December 2026',
    readTime: '5 min read',
    title: 'Hardening AndroidX WebView against SSL downgrade and intent hijacking',
    excerpt:
      'A practical guide to strict SslErrorHandler.cancel() policies, safe browsing callbacks, disabled file/content access, and explicit allow-listing for external URI intents like tel:, mailto:, and geo:.',
  },
  {
    id: 'art-3',
    category: 'Performance',
    date: 'November 2026',
    readTime: '3 min read',
    title: 'Memory-aware tab suspension in multi-WebView Compose apps',
    excerpt:
      'Retaining WebViewState snapshots while destroying off-screen Chromium renderers cuts RAM footprint dramatically on mid-range Android handsets without sacrificing back-forward stacks.',
  },
];
