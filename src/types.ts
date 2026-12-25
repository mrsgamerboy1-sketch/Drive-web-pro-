export type AppScreen =
  | 'splash'
  | 'onboarding'
  | 'home'
  | 'browser'
  | 'tabs'
  | 'bookmarks'
  | 'history'
  | 'downloads'
  | 'privacy'
  | 'settings'
  | 'auto'
  | 'rear_stereo'
  | 'about';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ColorPalette = 'cobalt' | 'teal' | 'forest' | 'amber';
export type SearchEngineId = 'google' | 'duckduckgo' | 'brave' | 'bing' | 'ecosia' | 'custom';
export type BrowserViewMode = 'mobile' | 'desktop';
export type HistoryRetentionDays = 7 | 30 | 90 | 3650;
export type StartupBehavior = 'homepage' | 'restore' | 'blank';
export type DownloadBehavior = 'ask' | 'auto';
export type CookiePolicy = 'allow_all' | 'block_third_party' | 'block_all';
export type WallpaperId = 'alpine' | 'coastal' | 'minimal';
export type MediaViewportMode = 'phone' | 'tablet' | 'desktop';

export interface SearchEngineConfig {
  id: SearchEngineId;
  name: string;
  urlTemplate: string; // contains %s placeholder
  domain: string;
}

export interface BrowserTab {
  id: string;
  url: string;
  title: string;
  isPrivate: boolean;
  groupId: string | null;
  historyStack: string[];
  historyIndex: number;
  isLoading: boolean;
  progress: number;
  isSuspended: boolean;
  lastActiveAt: number;
  zoom: number;
  viewMode: BrowserViewMode;
  hasMediaPlaying?: boolean;
  blockedTrackersOnPage: number;
  popupAttemptsBlocked: number;
  scrollY: number;
  createdAt: number;
}

export interface TabGroup {
  id: string;
  name: string;
  color: 'cobalt' | 'teal' | 'forest' | 'amber' | 'slate';
  collapsed: boolean;
}

export interface ClosedTabRecord {
  id: string;
  url: string;
  title: string;
  isPrivate: boolean;
  closedAt: number;
}

export interface BookmarkFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folderId: string;
  createdAt: number;
  visitCount: number;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
  isSecure: boolean;
  trackersBlocked: number;
}

export interface HomeShortcut {
  id: string;
  title: string;
  url: string;
  monogram: string;
  accent: ColorPalette;
}

export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed' | 'canceled';

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  downloadedBytes: number;
  status: DownloadStatus;
  createdAt: number;
  completedAt?: number;
  errorMessage?: string;
  payloadKind?: 'text' | 'json' | 'html' | 'wav' | 'zip' | 'external';
  payloadContent?: string;
}

export type SitePermissionKey = 'camera' | 'microphone' | 'location' | 'notifications' | 'storage';
export type PermissionDecision = 'allow' | 'ask' | 'block';

export interface SitePermissionRecord {
  origin: string;
  permissions: Record<SitePermissionKey, PermissionDecision>;
  updatedAt: number;
}

export interface BrowserSettings {
  defaultSearchEngine: SearchEngineId;
  customSearchTemplate: string;
  homepageUrl: string;
  defaultViewMode: BrowserViewMode;
  themeMode: ThemeMode;
  colorPalette: ColorPalette;
  textSizePercent: number;
  javaScriptEnabled: boolean;
  cookiePolicy: CookiePolicy;
  blockPopups: boolean;
  trackerBlocking: boolean;
  contentFiltering: boolean;
  downloadsDirectory: string;
  historyRetentionDays: HistoryRetentionDays;
  downloadBehavior: DownloadBehavior;
  startupBehavior: StartupBehavior;
  wallpaper: WallpaperId;
  autoSuspendIdleTabs: boolean;
  onboardingComplete: boolean;
}

export interface PrivacyMetrics {
  totalTrackersBlocked: number;
  totalPopupsBlocked: number;
  sslErrorsRefused: number;
  cookiesClearedCount: number;
  lastClearedAt: number | null;
}

export type CarTemplateId = 'pane' | 'list' | 'media' | 'grid' | 'message' | 'video';

export interface AndroidProjectFile {
  path: string;
  layer:
    | 'Project & Gradle'
    | 'Manifest & Security'
    | 'Data Layer'
    | 'Domain Layer'
    | 'Browser Engine'
    | 'Presentation (Compose)'
    | 'Android Auto'
    | 'Tests & Docs';
  language: 'kotlin' | 'xml' | 'toml' | 'gradle' | 'proguard' | 'markdown' | 'yaml' | 'properties';
  summary: string;
  content: string;
}

export type SecurityLevel = 'internal' | 'secure' | 'insecure' | 'ssl_error' | 'external' | 'invalid';

export interface UrlClassification {
  normalizedUrl: string;
  hostname: string;
  protocol: string;
  securityLevel: SecurityLevel;
  isSearchQuery: boolean;
  isExternalIntent: boolean;
  externalScheme?: string;
}
