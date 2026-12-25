import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppScreen,
  BookmarkFolder,
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ClosedTabRecord,
  ColorPalette,
  DownloadItem,
  HistoryItem,
  HomeShortcut,
  PermissionDecision,
  PrivacyMetrics,
  SitePermissionKey,
  SitePermissionRecord,
  TabGroup,
} from '../types';
import {
  DEFAULT_SETTINGS,
  INITIAL_BOOKMARKS,
  INITIAL_DOWNLOADS,
  INITIAL_FOLDERS,
  INITIAL_HISTORY,
  INITIAL_PERMISSIONS,
  INITIAL_PRIVACY_METRICS,
  INITIAL_SHORTCUTS,
  INITIAL_TAB_GROUPS,
  INITIAL_TABS,
} from '../data/seedData';
import { ANDROID_PROJECT_FILES } from '../data/androidProjectFiles';
import {
  classifyNavigationInput,
  countSimulatedTrackersForUrl,
  detectMimeType,
  exportBookmarksToNetscapeHtml,
  getDisplayTitleForUrl,
  importBookmarksFromHtmlOrJson,
  pruneHistoryByRetention,
} from '../utils/browserEngine';
import { buildZipBytes, triggerBlobDownload } from '../utils/zipBuilder';
import { buildAmbientWavBlob, DRIVE_AUDIO_TRACKS } from '../utils/audioSynth';

const STORAGE_KEY = 'driveweb_pro_state_v1';

interface PersistedState {
  settings: BrowserSettings;
  tabs: BrowserTab[];
  activeTabId: string;
  tabGroups: TabGroup[];
  closedTabs: ClosedTabRecord[];
  folders: BookmarkFolder[];
  bookmarks: BookmarkItem[];
  history: HistoryItem[];
  shortcuts: HomeShortcut[];
  downloads: DownloadItem[];
  permissions: SitePermissionRecord[];
  privacyMetrics: PrivacyMetrics;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const settings = { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) };
      const tabs =
        Array.isArray(parsed.tabs) && parsed.tabs.length > 0
          ? parsed.tabs.filter((t) => !t.isPrivate)
          : INITIAL_TABS;
      const safeTabs = tabs.length > 0 ? tabs : INITIAL_TABS;
      const activeTabId =
        parsed.activeTabId && safeTabs.some((t) => t.id === parsed.activeTabId)
          ? parsed.activeTabId
          : safeTabs[0].id;
      return {
        settings,
        tabs: safeTabs,
        activeTabId,
        tabGroups: Array.isArray(parsed.tabGroups) ? parsed.tabGroups : INITIAL_TAB_GROUPS,
        closedTabs: Array.isArray(parsed.closedTabs) ? parsed.closedTabs : [],
        folders:
          Array.isArray(parsed.folders) && parsed.folders.length > 0
            ? parsed.folders
            : INITIAL_FOLDERS,
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : INITIAL_BOOKMARKS,
        history: pruneHistoryByRetention(
          Array.isArray(parsed.history) ? parsed.history : INITIAL_HISTORY,
          settings.historyRetentionDays
        ),
        shortcuts: Array.isArray(parsed.shortcuts) ? parsed.shortcuts : INITIAL_SHORTCUTS,
        downloads: Array.isArray(parsed.downloads) ? parsed.downloads : INITIAL_DOWNLOADS,
        permissions: Array.isArray(parsed.permissions) ? parsed.permissions : INITIAL_PERMISSIONS,
        privacyMetrics: {
          ...INITIAL_PRIVACY_METRICS,
          ...(parsed.privacyMetrics ?? {}),
        },
      };
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or corrupted
  }
  return {
    settings: DEFAULT_SETTINGS,
    tabs: INITIAL_TABS,
    activeTabId: INITIAL_TABS[0].id,
    tabGroups: INITIAL_TAB_GROUPS,
    closedTabs: [],
    folders: INITIAL_FOLDERS,
    bookmarks: INITIAL_BOOKMARKS,
    history: INITIAL_HISTORY,
    shortcuts: INITIAL_SHORTCUTS,
    downloads: INITIAL_DOWNLOADS,
    permissions: INITIAL_PERMISSIONS,
    privacyMetrics: INITIAL_PRIVACY_METRICS,
  };
}

export interface ExternalIntentPrompt {
  url: string;
  scheme: string;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

export function useBrowserStore() {
  const initial = useMemo(() => loadInitialState(), []);
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [screen, setScreen] = useState<AppScreen>(() => {
    if (autostart) return 'home';
    if (!initial.settings.onboardingComplete) return 'splash';
    return initial.settings.startupBehavior === 'restore' ? 'browser' : 'home';
  });

  const [settings, setSettings] = useState<BrowserSettings>(initial.settings);
  const [tabs, setTabs] = useState<BrowserTab[]>(initial.tabs);
  const [activeTabId, setActiveTabId] = useState<string>(initial.activeTabId);
  const [tabGroups, setTabGroups] = useState<TabGroup[]>(initial.tabGroups);
  const [closedTabs, setClosedTabs] = useState<ClosedTabRecord[]>(initial.closedTabs);
  const [folders, setFolders] = useState<BookmarkFolder[]>(initial.folders);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(initial.bookmarks);
  const [history, setHistory] = useState<HistoryItem[]>(initial.history);
  const [shortcuts, setShortcuts] = useState<HomeShortcut[]>(initial.shortcuts);
  const [downloads, setDownloads] = useState<DownloadItem[]>(initial.downloads);
  const [permissions, setPermissions] = useState<SitePermissionRecord[]>(initial.permissions);
  const [privacyMetrics, setPrivacyMetrics] = useState<PrivacyMetrics>(initial.privacyMetrics);
  const [externalIntentPrompt, setExternalIntentPrompt] = useState<ExternalIntentPrompt | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const downloadTimersRef = useRef<Map<string, number>>(new Map());
  const navTimersRef = useRef<Map<string, number>>(new Map());

  const showToast = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = makeId('toast');
    setToast({ id, message, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Apply theme mode & dynamic color palette to document root
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark =
        window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark =
        settings.themeMode === 'dark' || (settings.themeMode === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);
      root.setAttribute('data-palette', settings.colorPalette);
    };
    apply();
    if (settings.themeMode === 'system' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply();
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [settings.themeMode, settings.colorPalette]);

  // Persist non-private state to localStorage
  useEffect(() => {
    try {
      const nonPrivateTabs = tabs.filter((t) => !t.isPrivate);
      const persistActiveId = nonPrivateTabs.some((t) => t.id === activeTabId)
        ? activeTabId
        : nonPrivateTabs[0]?.id ?? '';
      const payload: PersistedState = {
        settings,
        tabs: nonPrivateTabs,
        activeTabId: persistActiveId,
        tabGroups,
        closedTabs: closedTabs.filter((c) => !c.isPrivate).slice(0, 20),
        folders,
        bookmarks,
        history,
        shortcuts,
        downloads,
        permissions,
        privacyMetrics,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota failures silently
    }
  }, [
    settings,
    tabs,
    activeTabId,
    tabGroups,
    closedTabs,
    folders,
    bookmarks,
    history,
    shortcuts,
    downloads,
    permissions,
    privacyMetrics,
  ]);

  // Cleanup timers on unmount
  useEffect(() => {
    const dTimers = downloadTimersRef.current;
    const nTimers = navTimersRef.current;
    return () => {
      dTimers.forEach((id) => window.clearInterval(id));
      nTimers.forEach((id) => window.clearInterval(id));
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Auto-advance splash screen gracefully when not skipped
  useEffect(() => {
    if (screen === 'splash') {
      const timer = window.setTimeout(() => {
        setScreen(settings.onboardingComplete ? 'home' : 'onboarding');
      }, 1500);
      return () => window.clearTimeout(timer);
    }
  }, [screen, settings.onboardingComplete]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const updateSettings = useCallback((patch: Partial<BrowserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.historyRetentionDays !== undefined) {
        setHistory((h) => pruneHistoryByRetention(h, patch.historyRetentionDays!));
      }
      return next;
    });
  }, []);

  const completeOnboarding = useCallback(() => {
    setSettings((prev) => ({ ...prev, onboardingComplete: true }));
    setScreen('home');
  }, []);

  const startNavigationProgress = useCallback((tabId: string) => {
    const existing = navTimersRef.current.get(tabId);
    if (existing) window.clearInterval(existing);
    let progress = 18;
    const id = window.setInterval(() => {
      progress += Math.floor(20 + Math.random() * 24);
      if (progress >= 100) {
        window.clearInterval(id);
        navTimersRef.current.delete(tabId);
        setTabs((prev) =>
          prev.map((t) =>
            t.id === tabId ? { ...t, progress: 100, isLoading: false } : t
          )
        );
      } else {
        setTabs((prev) =>
          prev.map((t) => (t.id === tabId ? { ...t, progress, isLoading: true } : t))
        );
      }
    }, 90);
    navTimersRef.current.set(tabId, id);
  }, []);

  const navigate = useCallback(
    (rawInput: string, targetTabId?: string, switchToBrowser = true) => {
      const tabId = targetTabId ?? activeTabId;
      const classification = classifyNavigationInput(
        rawInput,
        settings.defaultSearchEngine,
        settings.customSearchTemplate
      );

      if (classification.isExternalIntent) {
        setExternalIntentPrompt({
          url: classification.normalizedUrl,
          scheme: classification.externalScheme ?? 'external:',
        });
        return;
      }

      const url = classification.normalizedUrl;
      const title = getDisplayTitleForUrl(url);
      const trackersBlocked = countSimulatedTrackersForUrl(url, settings.trackerBlocking);
      const isSslError = classification.securityLevel === 'ssl_error';

      const targetTab = tabs.find((t) => t.id === tabId);
      const isPrivate = targetTab?.isPrivate ?? false;

      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId) return t;
          const nextStack = t.historyStack.slice(0, t.historyIndex + 1);
          if (nextStack[nextStack.length - 1] !== url) {
            nextStack.push(url);
          }
          return {
            ...t,
            url,
            title,
            historyStack: nextStack,
            historyIndex: nextStack.length - 1,
            isLoading: url !== 'driveweb://home',
            progress: url === 'driveweb://home' ? 100 : 18,
            isSuspended: false,
            lastActiveAt: Date.now(),
            blockedTrackersOnPage: trackersBlocked,
          };
        })
      );

      if (url !== 'driveweb://home') {
        startNavigationProgress(tabId);
      }

      if (isSslError) {
        setPrivacyMetrics((m) => ({ ...m, sslErrorsRefused: m.sslErrorsRefused + 1 }));
        showToast('Untrusted certificate blocked — SSL errors are never bypassed.', 'warning');
      } else if (trackersBlocked > 0) {
        setPrivacyMetrics((m) => ({
          ...m,
          totalTrackersBlocked: m.totalTrackersBlocked + trackersBlocked,
        }));
      }

      // Only record history for non-private tabs and real navigable pages
      if (!isPrivate && url !== 'driveweb://home' && url !== 'driveweb://blocked') {
        const entry: HistoryItem = {
          id: makeId('his'),
          title,
          url,
          visitedAt: Date.now(),
          isSecure:
            classification.securityLevel === 'secure' ||
            classification.securityLevel === 'internal',
          trackersBlocked,
        };
        setHistory((prev) =>
          pruneHistoryByRetention([entry, ...prev], settings.historyRetentionDays)
        );
      }

      if (switchToBrowser) {
        setScreen(url === 'driveweb://home' ? 'home' : 'browser');
      }
    },
    [
      activeTabId,
      settings.customSearchTemplate,
      settings.defaultSearchEngine,
      settings.historyRetentionDays,
      settings.trackerBlocking,
      showToast,
      startNavigationProgress,
      tabs,
    ]
  );

  const openNewTab = useCallback(
    (
      url = 'driveweb://home',
      options?: { isPrivate?: boolean; groupId?: string | null; switchTo?: boolean }
    ) => {
      const id = makeId('tab');
      const isPrivate = options?.isPrivate ?? false;
      const classification = classifyNavigationInput(
        url,
        settings.defaultSearchEngine,
        settings.customSearchTemplate
      );
      const finalUrl = classification.normalizedUrl;
      const title = getDisplayTitleForUrl(finalUrl);
      const trackersBlocked = countSimulatedTrackersForUrl(finalUrl, settings.trackerBlocking);

      const newTab: BrowserTab = {
        id,
        url: finalUrl,
        title,
        isPrivate,
        groupId: options?.groupId ?? null,
        historyStack: [finalUrl],
        historyIndex: 0,
        isLoading: finalUrl !== 'driveweb://home',
        progress: finalUrl === 'driveweb://home' ? 100 : 18,
        isSuspended: false,
        lastActiveAt: Date.now(),
        zoom: 100,
        viewMode: settings.defaultViewMode,
        blockedTrackersOnPage: trackersBlocked,
        popupAttemptsBlocked: 0,
        scrollY: 0,
        createdAt: Date.now(),
      };

      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(id);

      if (finalUrl !== 'driveweb://home') {
        startNavigationProgress(id);
        if (!isPrivate && finalUrl !== 'driveweb://blocked') {
          setHistory((prev) => [
            {
              id: makeId('his'),
              title,
              url: finalUrl,
              visitedAt: Date.now(),
              isSecure: classification.securityLevel !== 'insecure',
              trackersBlocked,
            },
            ...prev,
          ]);
        }
      }

      if (options?.switchTo !== false) {
        setScreen(finalUrl === 'driveweb://home' ? 'home' : 'browser');
      }
      if (isPrivate) {
        showToast('Opened private tab — history and cookies are isolated.', 'info');
      }
      return id;
    },
    [
      settings.customSearchTemplate,
      settings.defaultSearchEngine,
      settings.defaultViewMode,
      settings.trackerBlocking,
      showToast,
      startNavigationProgress,
    ]
  );

  const selectTab = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, isSuspended: false, lastActiveAt: Date.now() } : t
      )
    );
    setActiveTabId(tabId);
    const found = tabs.find((t) => t.id === tabId);
    setScreen(found?.url === 'driveweb://home' ? 'home' : 'browser');
  }, [tabs]);

  const closeTab = useCallback(
    (tabId: string) => {
      const target = tabs.find((t) => t.id === tabId);
      if (target && !target.isPrivate) {
        setClosedTabs((prev) => [
          {
            id: target.id,
            url: target.url,
            title: target.title,
            isPrivate: false,
            closedAt: Date.now(),
          },
          ...prev.slice(0, 19),
        ]);
      }
      setTabs((prev) => {
        const remaining = prev.filter((t) => t.id !== tabId);
        if (remaining.length === 0) {
          const replacement: BrowserTab = {
            id: makeId('tab'),
            url: 'driveweb://home',
            title: 'New Tab',
            isPrivate: false,
            groupId: null,
            historyStack: ['driveweb://home'],
            historyIndex: 0,
            isLoading: false,
            progress: 100,
            isSuspended: false,
            lastActiveAt: Date.now(),
            zoom: 100,
            viewMode: settings.defaultViewMode,
            blockedTrackersOnPage: 0,
            popupAttemptsBlocked: 0,
            scrollY: 0,
            createdAt: Date.now(),
          };
          setActiveTabId(replacement.id);
          return [replacement];
        }
        if (activeTabId === tabId) {
          setActiveTabId(remaining[remaining.length - 1].id);
        }
        return remaining;
      });
    },
    [activeTabId, settings.defaultViewMode, tabs]
  );

  const duplicateTab = useCallback(
    (tabId: string) => {
      const source = tabs.find((t) => t.id === tabId);
      if (!source) return;
      const copy: BrowserTab = {
        ...source,
        id: makeId('tab'),
        lastActiveAt: Date.now(),
        createdAt: Date.now(),
        isSuspended: false,
      };
      setTabs((prev) => [...prev, copy]);
      setActiveTabId(copy.id);
      showToast(`Duplicated "${source.title}".`, 'success');
    },
    [showToast, tabs]
  );

  const toggleTabSuspended = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, isSuspended: !t.isSuspended } : t
      )
    );
  }, []);

  const suspendBackgroundTabs = useCallback(() => {
    let count = 0;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId && !t.isSuspended) {
          count += 1;
          return { ...t, isSuspended: true };
        }
        return t;
      })
    );
    showToast(
      count > 0 ? `Suspended ${count} background tab${count === 1 ? '' : 's'} to free memory.` : 'All background tabs are already suspended.',
      'success'
    );
  }, [activeTabId, showToast]);

  const restoreClosedTab = useCallback(
    (closedId: string) => {
      const record = closedTabs.find((c) => c.id === closedId);
      if (!record) return;
      setClosedTabs((prev) => prev.filter((c) => c.id !== closedId));
      openNewTab(record.url, { switchTo: true });
    },
    [closedTabs, openNewTab]
  );

  const assignTabGroup = useCallback((tabId: string, groupId: string | null) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, groupId } : t)));
  }, []);

  const createTabGroup = useCallback(
    (name: string, color: TabGroup['color'] = 'cobalt') => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setTabGroups((prev) => [
        ...prev,
        { id: makeId('grp'), name: trimmed, color, collapsed: false },
      ]);
      showToast(`Created tab group "${trimmed}".`, 'success');
    },
    [showToast]
  );

  const toggleGroupCollapsed = useCallback((groupId: string) => {
    setTabGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, collapsed: !g.collapsed } : g))
    );
  }, []);

  const goBack = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId || t.historyIndex <= 0) return t;
        const nextIdx = t.historyIndex - 1;
        const nextUrl = t.historyStack[nextIdx];
        if (nextUrl === 'driveweb://home') setScreen('home');
        return {
          ...t,
          historyIndex: nextIdx,
          url: nextUrl,
          title: getDisplayTitleForUrl(nextUrl),
          blockedTrackersOnPage: countSimulatedTrackersForUrl(nextUrl, settings.trackerBlocking),
        };
      })
    );
  }, [activeTabId, settings.trackerBlocking]);

  const goForward = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTabId || t.historyIndex >= t.historyStack.length - 1) return t;
        const nextIdx = t.historyIndex + 1;
        const nextUrl = t.historyStack[nextIdx];
        if (nextUrl !== 'driveweb://home') setScreen('browser');
        return {
          ...t,
          historyIndex: nextIdx,
          url: nextUrl,
          title: getDisplayTitleForUrl(nextUrl),
          blockedTrackersOnPage: countSimulatedTrackersForUrl(nextUrl, settings.trackerBlocking),
        };
      })
    );
  }, [activeTabId, settings.trackerBlocking]);

  const reloadActiveTab = useCallback(() => {
    if (!activeTab) return;
    startNavigationProgress(activeTab.id);
  }, [activeTab, startNavigationProgress]);

  const updateActiveTab = useCallback(
    (patch: Partial<BrowserTab>) => {
      setTabs((prev) => prev.map((t) => (t.id === activeTabId ? { ...t, ...patch } : t)));
    },
    [activeTabId]
  );

  const recordPopupBlocked = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId ? { ...t, popupAttemptsBlocked: t.popupAttemptsBlocked + 1 } : t
      )
    );
    setPrivacyMetrics((m) => ({ ...m, totalPopupsBlocked: m.totalPopupsBlocked + 1 }));
    showToast('Popup window blocked by browser security controls.', 'warning');
  }, [activeTabId, showToast]);

  // Bookmarks
  const addBookmark = useCallback(
    (title: string, url: string, folderId?: string) => {
      const targetFolder = folderId || folders[0]?.id || 'fld-general';
      const existing = bookmarks.find((b) => b.url === url);
      if (existing) {
        setBookmarks((prev) =>
          prev.map((b) =>
            b.id === existing.id ? { ...b, title: title.trim() || b.title, folderId: targetFolder } : b
          )
        );
        showToast('Updated bookmark.', 'success');
        return;
      }
      setBookmarks((prev) => [
        {
          id: makeId('bm'),
          title: title.trim() || getDisplayTitleForUrl(url),
          url,
          folderId: targetFolder,
          createdAt: Date.now(),
          visitCount: 1,
        },
        ...prev,
      ]);
      showToast('Added to bookmarks.', 'success');
    },
    [bookmarks, folders, showToast]
  );

  const updateBookmark = useCallback((id: string, patch: Partial<BookmarkItem>) => {
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }, []);

  const deleteBookmark = useCallback(
    (id: string) => {
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
      showToast('Removed bookmark.', 'info');
    },
    [showToast]
  );

  const addFolder = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setFolders((prev) => [...prev, { id: makeId('fld'), name: trimmed, createdAt: Date.now() }]);
      showToast(`Created folder "${trimmed}".`, 'success');
    },
    [showToast]
  );

  const deleteFolder = useCallback(
    (folderId: string) => {
      if (folders.length <= 1) return;
      const fallback = folders.find((f) => f.id !== folderId)!;
      setBookmarks((prev) =>
        prev.map((b) => (b.folderId === folderId ? { ...b, folderId: fallback.id } : b))
      );
      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      showToast(`Moved bookmarks to "${fallback.name}" and removed folder.`, 'info');
    },
    [folders, showToast]
  );

  // History
  const deleteHistoryItem = useCallback((id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast('Browsing history cleared.', 'success');
  }, [showToast]);

  // Shortcuts
  const addShortcut = useCallback(
    (title: string, rawUrl: string, accent: ColorPalette = 'cobalt') => {
      const classified = classifyNavigationInput(
        rawUrl,
        settings.defaultSearchEngine,
        settings.customSearchTemplate
      );
      if (classified.securityLevel === 'invalid') {
        showToast('Cannot add an unsafe scheme as a shortcut.', 'warning');
        return;
      }
      const cleanTitle = title.trim() || classified.hostname;
      const words = cleanTitle.split(/\s+/);
      const monogram =
        words.length >= 2
          ? (words[0][0] + words[1][0]).toUpperCase()
          : cleanTitle.slice(0, 2).toUpperCase();
      setShortcuts((prev) => [
        ...prev,
        { id: makeId('sc'), title: cleanTitle, url: classified.normalizedUrl, monogram, accent },
      ]);
      showToast(`Added shortcut "${cleanTitle}".`, 'success');
    },
    [settings.customSearchTemplate, settings.defaultSearchEngine, showToast]
  );

  const removeShortcut = useCallback((id: string) => {
    setShortcuts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // Downloads with real progressive simulation + real blob saving
  const runDownloadProgress = useCallback(
    (downloadId: string, onDone?: () => void) => {
      const prevTimer = downloadTimersRef.current.get(downloadId);
      if (prevTimer) window.clearInterval(prevTimer);

      const timer = window.setInterval(() => {
        setDownloads((prev) =>
          prev.map((d) => {
            if (d.id !== downloadId || d.status !== 'downloading') return d;
            const step = Math.max(Math.ceil(d.sizeBytes * 0.22), 256);
            const nextBytes = Math.min(d.sizeBytes, d.downloadedBytes + step);
            if (nextBytes >= d.sizeBytes) {
              window.clearInterval(timer);
              downloadTimersRef.current.delete(downloadId);
              if (onDone) onDone();
              return {
                ...d,
                downloadedBytes: d.sizeBytes,
                status: 'completed',
                completedAt: Date.now(),
              };
            }
            return { ...d, downloadedBytes: nextBytes };
          })
        );
      }, 240);
      downloadTimersRef.current.set(downloadId, timer);
    },
    []
  );

  const saveDownloadBlobToDevice = useCallback((item: DownloadItem) => {
    if (item.payloadKind === 'zip') {
      const zipBytes = buildZipBytes(
        ANDROID_PROJECT_FILES.map((f) => ({ path: `DriveWebPro/${f.path}`, content: f.content }))
      );
      const copy = new Uint8Array(zipBytes.length);
      copy.set(zipBytes);
      triggerBlobDownload(new Blob([copy], { type: 'application/zip' }), item.filename);
      return;
    }
    if (item.payloadKind === 'wav') {
      const blob = buildAmbientWavBlob(DRIVE_AUDIO_TRACKS[0]);
      triggerBlobDownload(blob, item.filename);
      return;
    }
    if (item.payloadContent) {
      triggerBlobDownload(new Blob([item.payloadContent], { type: item.mimeType }), item.filename);
    }
  }, []);

  const enqueueDownload = useCallback(
    (
      filename: string,
      url: string,
      options?: {
        sizeBytes?: number;
        payloadKind?: DownloadItem['payloadKind'];
        payloadContent?: string;
        autoSaveBlob?: boolean;
      }
    ) => {
      const mimeType = detectMimeType(filename);
      const sizeBytes =
        options?.sizeBytes ??
        (options?.payloadContent ? new TextEncoder().encode(options.payloadContent).length : 482000);
      const item: DownloadItem = {
        id: makeId('dl'),
        filename,
        url,
        mimeType,
        sizeBytes,
        downloadedBytes: 0,
        status: 'downloading',
        createdAt: Date.now(),
        payloadKind: options?.payloadKind ?? 'external',
        payloadContent: options?.payloadContent,
      };
      setDownloads((prev) => [item, ...prev]);
      showToast(`Downloading ${filename}`, 'info');

      runDownloadProgress(item.id, () => {
        showToast(`Download complete: ${filename}`, 'success');
        if (options?.autoSaveBlob) {
          saveDownloadBlobToDevice(item);
        }
      });
      return item.id;
    },
    [runDownloadProgress, saveDownloadBlobToDevice, showToast]
  );

  const exportAndroidProjectZip = useCallback(() => {
    const zipBytes = buildZipBytes(
      ANDROID_PROJECT_FILES.map((f) => ({ path: `DriveWebPro/${f.path}`, content: f.content }))
    );
    enqueueDownload(
      'DriveWebPro-AndroidStudio-Project.zip',
      'driveweb://blueprint/DriveWebPro-AndroidStudio-Project.zip',
      {
        sizeBytes: zipBytes.length,
        payloadKind: 'zip',
        autoSaveBlob: true,
      }
    );
  }, [enqueueDownload]);

  const exportBookmarksHtmlFile = useCallback(() => {
    const html = exportBookmarksToNetscapeHtml(folders, bookmarks);
    enqueueDownload('driveweb-bookmarks.html', 'driveweb://bookmarks/export.html', {
      payloadKind: 'html',
      payloadContent: html,
      autoSaveBlob: true,
    });
  }, [bookmarks, enqueueDownload, folders]);

  const exportBookmarksJsonFile = useCallback(() => {
    const json = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        folders: folders.map((f) => f.name),
        bookmarks: bookmarks.map((b) => ({
          title: b.title,
          url: b.url,
          folderName: folders.find((f) => f.id === b.folderId)?.name ?? 'General',
        })),
      },
      null,
      2
    );
    enqueueDownload('driveweb-bookmarks.json', 'driveweb://bookmarks/export.json', {
      payloadKind: 'json',
      payloadContent: json,
      autoSaveBlob: true,
    });
  }, [bookmarks, enqueueDownload, folders]);

  const importBookmarksText = useCallback(
    (raw: string): number => {
      const result = importBookmarksFromHtmlOrJson(raw, folders[0]?.id ?? 'fld-general');
      if (result.bookmarks.length === 0) {
        showToast('No valid bookmarks found in the provided file.', 'warning');
        return 0;
      }

      const folderMap = new Map(folders.map((f) => [f.name.toLowerCase(), f.id]));
      const newFolders: BookmarkFolder[] = [];
      for (const name of result.folders) {
        if (!folderMap.has(name.toLowerCase())) {
          const id = makeId('fld');
          folderMap.set(name.toLowerCase(), id);
          newFolders.push({ id, name, createdAt: Date.now() });
        }
      }
      if (newFolders.length > 0) {
        setFolders((prev) => [...prev, ...newFolders]);
      }

      const existingUrls = new Set(bookmarks.map((b) => b.url));
      const toAdd: BookmarkItem[] = [];
      for (const entry of result.bookmarks) {
        if (existingUrls.has(entry.url)) continue;
        existingUrls.add(entry.url);
        toAdd.push({
          id: makeId('bm'),
          title: entry.title,
          url: entry.url,
          folderId: folderMap.get(entry.folderName.toLowerCase()) ?? folders[0]?.id ?? 'fld-general',
          createdAt: Date.now(),
          visitCount: 0,
        });
      }

      if (toAdd.length > 0) {
        setBookmarks((prev) => [...toAdd, ...prev]);
        showToast(`Imported ${toAdd.length} bookmark${toAdd.length === 1 ? '' : 's'}.`, 'success');
      } else {
        showToast('All bookmarks from that file are already saved.', 'info');
      }
      return toAdd.length;
    },
    [bookmarks, folders, showToast]
  );

  const togglePauseDownload = useCallback(
    (id: string) => {
      const target = downloads.find((d) => d.id === id);
      if (!target) return;
      if (target.status === 'downloading') {
        const timer = downloadTimersRef.current.get(id);
        if (timer) window.clearInterval(timer);
        downloadTimersRef.current.delete(id);
        setDownloads((prev) => prev.map((d) => (d.id === id ? { ...d, status: 'paused' } : d)));
      } else if (target.status === 'paused' || target.status === 'failed' || target.status === 'canceled') {
        setDownloads((prev) =>
          prev.map((d) =>
            d.id === id
              ? {
                  ...d,
                  status: 'downloading',
                  downloadedBytes: target.status === 'canceled' ? 0 : d.downloadedBytes,
                  errorMessage: undefined,
                }
              : d
          )
        );
        runDownloadProgress(id);
      }
    },
    [downloads, runDownloadProgress]
  );

  const cancelDownload = useCallback((id: string) => {
    const timer = downloadTimersRef.current.get(id);
    if (timer) window.clearInterval(timer);
    downloadTimersRef.current.delete(id);
    setDownloads((prev) => prev.map((d) => (d.id === id ? { ...d, status: 'canceled' } : d)));
  }, []);

  const deleteDownload = useCallback((id: string) => {
    const timer = downloadTimersRef.current.get(id);
    if (timer) window.clearInterval(timer);
    downloadTimersRef.current.delete(id);
    setDownloads((prev) => prev.filter((d) => d.id !== id));
  }, []);

  // Site permissions
  const updateSitePermission = useCallback(
    (origin: string, key: SitePermissionKey, decision: PermissionDecision) => {
      setPermissions((prev) => {
        const exists = prev.some((p) => p.origin === origin);
        if (!exists) {
          return [
            {
              origin,
              permissions: {
                camera: 'ask',
                microphone: 'ask',
                location: 'ask',
                notifications: 'ask',
                storage: 'allow',
                [key]: decision,
              },
              updatedAt: Date.now(),
            },
            ...prev,
          ];
        }
        return prev.map((p) =>
          p.origin === origin
            ? { ...p, permissions: { ...p.permissions, [key]: decision }, updatedAt: Date.now() }
            : p
        );
      });
    },
    []
  );

  const clearBrowsingData = useCallback(
    (options: { history: boolean; cookies: boolean; cache: boolean; downloads: boolean; privateTabs: boolean }) => {
      if (options.history) setHistory([]);
      if (options.downloads) setDownloads([]);
      if (options.privateTabs) {
        setTabs((prev) => {
          const remaining = prev.filter((t) => !t.isPrivate);
          if (remaining.length === 0) return INITIAL_TABS.slice(0, 1);
          if (!remaining.some((t) => t.id === activeTabId)) setActiveTabId(remaining[0].id);
          return remaining;
        });
      }
      if (options.cookies || options.cache) {
        setPrivacyMetrics((m) => ({
          ...m,
          cookiesClearedCount: m.cookiesClearedCount + (options.cookies ? 18 : 0),
          lastClearedAt: Date.now(),
        }));
      }
      showToast('Selected browsing data cleared.', 'success');
    },
    [activeTabId, showToast]
  );

  return {
    screen,
    setScreen,
    settings,
    updateSettings,
    completeOnboarding,
    tabs,
    activeTab,
    activeTabId,
    tabGroups,
    closedTabs,
    folders,
    bookmarks,
    history,
    shortcuts,
    downloads,
    permissions,
    privacyMetrics,
    externalIntentPrompt,
    setExternalIntentPrompt,
    toast,
    showToast,
    navigate,
    openNewTab,
    selectTab,
    closeTab,
    duplicateTab,
    toggleTabSuspended,
    suspendBackgroundTabs,
    restoreClosedTab,
    assignTabGroup,
    createTabGroup,
    toggleGroupCollapsed,
    goBack,
    goForward,
    reloadActiveTab,
    updateActiveTab,
    recordPopupBlocked,
    addBookmark,
    updateBookmark,
    deleteBookmark,
    addFolder,
    deleteFolder,
    deleteHistoryItem,
    clearHistory,
    addShortcut,
    removeShortcut,
    enqueueDownload,
    saveDownloadBlobToDevice,
    togglePauseDownload,
    cancelDownload,
    deleteDownload,
    exportAndroidProjectZip,
    exportBookmarksHtmlFile,
    exportBookmarksJsonFile,
    importBookmarksText,
    updateSitePermission,
    clearBrowsingData,
  };
}
