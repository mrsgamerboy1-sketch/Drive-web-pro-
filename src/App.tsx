/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Bookmark,
  Car,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Home,
  Info,
  Layers,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Tv,
  X,
} from 'lucide-react';
import { AppScreen } from './types';
import { useBrowserStore } from './hooks/useBrowserStore';
import { SplashScreen } from './components/SplashScreen';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeScreen } from './components/HomeScreen';
import { BrowserScreen } from './components/BrowserScreen';
import { TabManagerScreen } from './components/TabManagerScreen';
import { BookmarksScreen } from './components/BookmarksScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { DownloadsScreen } from './components/DownloadsScreen';
import { PrivacyDashboardScreen } from './components/PrivacyDashboardScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { AndroidAutoScreen } from './components/AndroidAutoScreen';
import { RearStereoScreen } from './components/RearStereoScreen';
import { AboutBlueprintScreen } from './components/AboutBlueprintScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { buildAmbientWavBlob, DRIVE_AUDIO_TRACKS } from './utils/audioSynth';
import { INITIAL_DOWNLOADS } from './data/seedData';

const NAV_ITEMS: Array<{ id: AppScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'browser', label: 'Browser', icon: Globe },
  { id: 'tabs', label: 'Tabs', icon: Layers },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'privacy', label: 'Privacy', icon: ShieldCheck },
  { id: 'rear_stereo', label: 'Rear Stereo', icon: Tv },
  { id: 'auto', label: 'Android Auto', icon: Car },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About & Source', icon: Info },
];

const MOBILE_TABS: Array<{ id: AppScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'browser', label: 'Browser', icon: Globe },
  { id: 'rear_stereo', label: 'Stereo', icon: Tv },
  { id: 'tabs', label: 'Tabs', icon: Layers },
  { id: 'auto', label: 'Auto', icon: Car },
];

export default function App() {
  const store = useBrowserStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeTab = store.activeTab;
  const isCurrentBookmarked = store.bookmarks.some((b) => b.url === activeTab?.url);
  const isDark =
    store.settings.themeMode === 'dark' ||
    (store.settings.themeMode === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const handleToggleTheme = () => {
    store.updateSettings({ themeMode: isDark ? 'light' : 'dark' });
  };

  const handleSwitchScreen = (next: AppScreen) => {
    store.setScreen(next);
    setDrawerOpen(false);
  };

  const handleToggleBookmark = () => {
    if (!activeTab) return;
    const existing = store.bookmarks.find((b) => b.url === activeTab.url);
    if (existing) {
      store.deleteBookmark(existing.id);
    } else {
      store.addBookmark(activeTab.title, activeTab.url);
    }
  };

  const handleTriggerSampleDownload = (kind: 'txt' | 'json' | 'wav' | 'zip') => {
    if (kind === 'zip') {
      store.exportAndroidProjectZip();
      return;
    }
    if (kind === 'wav') {
      const blob = buildAmbientWavBlob(DRIVE_AUDIO_TRACKS[0]);
      store.enqueueDownload('coastal-morning-drive.wav', 'driveweb://media/coastal-morning-drive.wav', {
        sizeBytes: blob.size,
        payloadKind: 'wav',
        autoSaveBlob: true,
      });
      return;
    }
    if (kind === 'json') {
      store.enqueueDownload(
        'car-app-compliance-matrix.json',
        'driveweb://downloads-lab/car-app-compliance-matrix.json',
        {
          payloadKind: 'json',
          payloadContent: INITIAL_DOWNLOADS[1].payloadContent,
          autoSaveBlob: true,
        }
      );
      return;
    }
    store.enqueueDownload(
      'driveweb-security-checklist.txt',
      'driveweb://downloads-lab/driveweb-security-checklist.txt',
      {
        payloadKind: 'text',
        payloadContent: INITIAL_DOWNLOADS[0].payloadContent,
        autoSaveBlob: true,
      }
    );
  };

  if (store.screen === 'splash') {
    return (
      <SplashScreen
        onContinue={() =>
          store.setScreen(store.settings.onboardingComplete ? 'home' : 'onboarding')
        }
      />
    );
  }

  if (store.screen === 'onboarding') {
    return (
      <OnboardingScreen
        settings={store.settings}
        onUpdateSettings={store.updateSettings}
        onFinish={store.completeOnboarding}
      />
    );
  }

  const renderScreen = () => {
    switch (store.screen) {
      case 'home':
        return (
          <HomeScreen
            settings={store.settings}
            shortcuts={store.shortcuts}
            bookmarks={store.bookmarks}
            history={store.history}
            onNavigate={(q) => store.navigate(q)}
            onOpenNewPrivateTab={() => store.openNewTab('driveweb://home', { isPrivate: true })}
            onAddShortcut={store.addShortcut}
            onRemoveShortcut={store.removeShortcut}
            onUpdateSettings={store.updateSettings}
            onSwitchScreen={handleSwitchScreen}
          />
        );
      case 'browser':
        return activeTab ? (
          <BrowserScreen
            tab={activeTab}
            tabsCount={store.tabs.length}
            settings={store.settings}
            isBookmarked={isCurrentBookmarked}
            onNavigate={(q) => store.navigate(q)}
            onGoBack={store.goBack}
            onGoForward={store.goForward}
            onReload={store.reloadActiveTab}
            onToggleBookmark={handleToggleBookmark}
            onOpenTabs={() => handleSwitchScreen('tabs')}
            onOpenHome={() => store.navigate('driveweb://home')}
            onUpdateTab={store.updateActiveTab}
            onRecordPopupBlocked={store.recordPopupBlocked}
            onTriggerSampleDownload={handleTriggerSampleDownload}
            onOpenAndroidAuto={() => handleSwitchScreen('auto')}
          />
        ) : null;
      case 'tabs':
        return (
          <TabManagerScreen
            tabs={store.tabs}
            activeTabId={store.activeTabId}
            tabGroups={store.tabGroups}
            closedTabs={store.closedTabs}
            onSelectTab={store.selectTab}
            onNewTab={(isPrivate, groupId) => store.openNewTab('driveweb://home', { isPrivate, groupId })}
            onCloseTab={store.closeTab}
            onDuplicateTab={store.duplicateTab}
            onToggleSuspend={store.toggleTabSuspended}
            onSuspendBackground={store.suspendBackgroundTabs}
            onRestoreClosed={store.restoreClosedTab}
            onCreateGroup={store.createTabGroup}
            onAssignGroup={store.assignTabGroup}
            onToggleGroupCollapsed={store.toggleGroupCollapsed}
          />
        );
      case 'bookmarks':
        return (
          <BookmarksScreen
            folders={store.folders}
            bookmarks={store.bookmarks}
            onNavigate={(url) => store.navigate(url)}
            onAddBookmark={store.addBookmark}
            onUpdateBookmark={store.updateBookmark}
            onDeleteBookmark={store.deleteBookmark}
            onAddFolder={store.addFolder}
            onDeleteFolder={store.deleteFolder}
            onExportHtml={store.exportBookmarksHtmlFile}
            onExportJson={store.exportBookmarksJsonFile}
            onImportText={store.importBookmarksText}
          />
        );
      case 'history':
        return (
          <HistoryScreen
            history={store.history}
            retentionDays={store.settings.historyRetentionDays}
            onUpdateRetention={(days) => store.updateSettings({ historyRetentionDays: days })}
            onNavigate={(url) => store.navigate(url)}
            onDeleteItem={store.deleteHistoryItem}
            onClearAll={store.clearHistory}
          />
        );
      case 'downloads':
        return (
          <DownloadsScreen
            downloads={store.downloads}
            directory={store.settings.downloadsDirectory}
            onPauseResume={store.togglePauseDownload}
            onCancel={store.cancelDownload}
            onDelete={store.deleteDownload}
            onSaveBlob={store.saveDownloadBlobToDevice}
            onEnqueueCustom={(filename, url) => store.enqueueDownload(filename, url)}
            onExportProjectZip={store.exportAndroidProjectZip}
          />
        );
      case 'privacy':
        return (
          <PrivacyDashboardScreen
            settings={store.settings}
            history={store.history}
            privacyMetrics={store.privacyMetrics}
            permissions={store.permissions}
            privateTabsCount={store.tabs.filter((t) => t.isPrivate).length}
            onUpdateSettings={store.updateSettings}
            onUpdatePermission={store.updateSitePermission}
            onClearData={store.clearBrowsingData}
            onOpenPrivacyLab={() => store.navigate('driveweb://privacy-test')}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            settings={store.settings}
            onUpdateSettings={store.updateSettings}
            onReplayOnboarding={() => store.setScreen('onboarding')}
          />
        );
      case 'auto':
        return (
          <AndroidAutoScreen
            bookmarks={store.bookmarks}
            privacyMetrics={store.privacyMetrics}
            onOpenOnPhone={(url) => store.navigate(url, undefined, true)}
            onOpenRearStereo={() => handleSwitchScreen('rear_stereo')}
          />
        );
      case 'rear_stereo':
        return <RearStereoScreen onExit={() => handleSwitchScreen('home')} />;
      case 'about':
        return <AboutBlueprintScreen onExportProjectZip={store.exportAndroidProjectZip} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex bg-[var(--canvas)] text-[var(--ink)]">
      {/* Desktop Left Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--surface)] sticky top-0 h-screen"
      >
        <div className="px-5 py-5 border-b border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => handleSwitchScreen('home')}
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap accent-ring rounded-lg"
          >
            DriveWeb Pro
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = store.screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchScreen(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[42px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap accent-ring ${
                  active
                    ? 'accent-soft-bg'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'tabs' && (
                  <span className="text-xs font-mono tabular-nums opacity-80">
                    {store.tabs.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          <PWAInstallButton
            variant="sidebar"
            onDownloadAndroidZip={store.exportAndroidProjectZip}
          />
          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 min-h-[42px] rounded-xl text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] transition-colors accent-ring"
          >
            <span className="flex items-center gap-3">
              {isDark ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isDark ? 'Light theme' : 'Dark theme'}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Header (52px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] flex items-center justify-between gap-4 px-4 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => handleSwitchScreen('home')}
            className="font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0 accent-ring"
          >
            DriveWeb Pro
          </button>
          <div className="flex items-center gap-1.5">
            <PWAInstallButton
              variant="compact"
              onDownloadAndroidZip={store.exportAndroidProjectZip}
            />
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] accent-ring"
            >
              {isDark ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[var(--surface-alt)] accent-ring"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 pb-20 lg:pb-0">{renderScreen()}</main>
      </div>

      {/* Mobile Bottom Navigation Bar (56px, total sticky 108px < 15% of 844px) */}
      <nav
        aria-label="Quick mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-[56px] grid grid-cols-5 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)]"
      >
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const active = store.screen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSwitchScreen(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'accent-text' : 'text-[var(--ink-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Navigation Drawer */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="w-72 max-w-[85vw] h-full bg-[var(--surface)] border-l border-[var(--border-subtle)] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
              <span className="font-display font-bold">Menu</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[var(--surface-alt)]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = store.screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSwitchScreen(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-3 min-h-[46px] rounded-xl text-sm font-medium ${
                      active ? 'accent-soft-bg' : 'hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'tabs' && (
                      <span className="text-xs font-mono tabular-nums">{store.tabs.length}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[var(--border-subtle)]">
              <PWAInstallButton
                variant="sidebar"
                onDownloadAndroidZip={() => {
                  store.exportAndroidProjectZip();
                  setDrawerOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* External Intent Confirmation Dialog */}
      {store.externalIntentPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="external-intent-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 shadow-xl space-y-4">
            <h2 id="external-intent-title" className="text-lg font-semibold">
              Open external application?
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              This link requests an external Android scheme (
              <code className="font-mono text-xs">{store.externalIntentPrompt.scheme}</code>). Only
              continue if you trust the destination:
            </p>
            <div className="p-3 rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-xs font-mono break-all">
              {store.externalIntentPrompt.url}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => store.setExternalIntentPrompt(null)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-alt)]"
              >
                Cancel
              </button>
              <a
                href={store.externalIntentPrompt.url}
                onClick={() => {
                  store.setExternalIntentPrompt(null);
                  store.showToast('External intent handed off to OS handler.', 'info');
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium"
              >
                <span>Open app</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {store.toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed z-50 left-4 right-4 lg:left-auto lg:right-6 bottom-20 lg:bottom-6 max-w-sm lg:w-auto px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
            store.toast.tone === 'success'
              ? 'bg-emerald-700 text-white border-emerald-600'
              : store.toast.tone === 'warning'
              ? 'bg-amber-700 text-white border-amber-600'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {store.toast.message}
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
