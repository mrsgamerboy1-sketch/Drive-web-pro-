import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  EyeOff,
  FolderPlus,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { BrowserTab, ClosedTabRecord, TabGroup } from '../types';

interface TabManagerScreenProps {
  tabs: BrowserTab[];
  activeTabId: string;
  tabGroups: TabGroup[];
  closedTabs: ClosedTabRecord[];
  onSelectTab: (id: string) => void;
  onNewTab: (isPrivate?: boolean, groupId?: string | null) => void;
  onCloseTab: (id: string) => void;
  onDuplicateTab: (id: string) => void;
  onToggleSuspend: (id: string) => void;
  onSuspendBackground: () => void;
  onRestoreClosed: (id: string) => void;
  onCreateGroup: (name: string, color: TabGroup['color']) => void;
  onAssignGroup: (tabId: string, groupId: string | null) => void;
  onToggleGroupCollapsed: (groupId: string) => void;
}

const GROUP_DOT: Record<TabGroup['color'], string> = {
  cobalt: 'bg-blue-600',
  teal: 'bg-teal-600',
  forest: 'bg-emerald-600',
  amber: 'bg-amber-600',
  slate: 'bg-slate-500',
};

export const TabManagerScreen: React.FC<TabManagerScreenProps> = ({
  tabs,
  activeTabId,
  tabGroups,
  closedTabs,
  onSelectTab,
  onNewTab,
  onCloseTab,
  onDuplicateTab,
  onToggleSuspend,
  onSuspendBackground,
  onRestoreClosed,
  onCreateGroup,
  onAssignGroup,
  onToggleGroupCollapsed,
}) => {
  const [filter, setFilter] = useState<'all' | 'standard' | 'private'>('all');
  const [newGroupName, setNewGroupName] = useState('');
  const [showGroupForm, setShowGroupForm] = useState(false);

  const visibleTabs = tabs.filter((t) => {
    if (filter === 'standard') return !t.isPrivate;
    if (filter === 'private') return t.isPrivate;
    return true;
  });

  const activeCount = tabs.filter((t) => !t.isSuspended).length;
  const suspendedCount = tabs.filter((t) => t.isSuspended).length;
  const estimatedRamMb = activeCount * 58 + suspendedCount * 8;

  const handleAddGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    onCreateGroup(newGroupName, 'cobalt');
    setNewGroupName('');
    setShowGroupForm(false);
  };

  const renderTabCard = (tab: BrowserTab) => {
    const isActive = tab.id === activeTabId;
    return (
      <div
        key={tab.id}
        className={`flex flex-col rounded-2xl border overflow-hidden transition-colors ${
          isActive
            ? 'accent-border bg-[var(--surface)]'
            : 'border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]'
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectTab(tab.id)}
          className="text-left p-4 flex-1 flex flex-col gap-2 accent-ring"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-semibold truncate">
                {tab.isPrivate && <EyeOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />}
                <span className="truncate">{tab.title}</span>
              </div>
              <div className="text-xs text-[var(--ink-muted)] font-mono truncate mt-0.5">{tab.url}</div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 text-xs text-[var(--ink-muted)] mt-auto pt-2 tabular-nums">
            <span>{isActive ? 'Active' : tab.isSuspended ? 'Suspended' : 'Background'}</span>
            <span aria-hidden="true">·</span>
            <span>{tab.isPrivate ? 'Private' : 'Standard'}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{tab.viewMode}</span>
          </div>
        </button>

        <div className="flex items-center justify-between gap-1 px-3 py-2 border-t border-[var(--border-subtle)] bg-[var(--surface-alt)]/50">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicateTab(tab.id)}
              aria-label={`Duplicate tab ${tab.title}`}
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] accent-ring"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onToggleSuspend(tab.id)}
              aria-label={tab.isSuspended ? `Wake tab ${tab.title}` : `Suspend tab ${tab.title}`}
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] accent-ring"
            >
              {tab.isSuspended ? (
                <PlayCircle className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PauseCircle className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <label className="sr-only" htmlFor={`group-select-${tab.id}`}>
              Assign group for {tab.title}
            </label>
            <select
              id={`group-select-${tab.id}`}
              value={tab.groupId ?? ''}
              onChange={(e) => onAssignGroup(tab.id, e.target.value || null)}
              className="text-xs bg-transparent border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 text-[var(--ink)] outline-none max-w-[110px]"
            >
              <option value="">No group</option>
              {tabGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => onCloseTab(tab.id)}
            aria-label={`Close tab ${tab.title}`}
            className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-600 hover:bg-[var(--surface-alt)] accent-ring"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  const ungroupedTabs = visibleTabs.filter((t) => !t.groupId);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header & actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Tab Manager</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
            {tabs.length} open tabs · {activeCount} active · {suspendedCount} suspended · Est. {estimatedRamMb} MB memory
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNewTab(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New tab</span>
          </button>
          <button
            type="button"
            onClick={() => onNewTab(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <EyeOff className="w-4 h-4" aria-hidden="true" />
            <span>Private tab</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGroupForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            <span>New group</span>
          </button>
          <button
            type="button"
            onClick={onSuspendBackground}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <PauseCircle className="w-4 h-4" aria-hidden="true" />
            <span>Free memory</span>
          </button>
        </div>
      </div>

      {showGroupForm && (
        <form
          onSubmit={handleAddGroup}
          className="flex flex-wrap items-center gap-2 p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)]"
        >
          <label htmlFor="new-tab-group-name" className="sr-only">
            Tab group name
          </label>
          <input
            id="new-tab-group-name"
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="Group name (e.g., Research)"
            className="flex-1 min-w-[200px] px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium accent-ring"
          >
            Create group
          </button>
        </form>
      )}

      {/* Filter segmented control */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-alt)] border border-[var(--border-subtle)]">
        {(['all', 'standard', 'private'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setFilter(mode)}
            className={`px-4 py-2 min-h-[38px] rounded-lg text-sm font-medium capitalize transition-colors whitespace-nowrap shrink-0 accent-ring ${
              filter === mode
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {mode}
          </button>
        ))}
      </div>

      {/* Grouped tabs */}
      {tabGroups.map((group) => {
        const groupTabs = visibleTabs.filter((t) => t.groupId === group.id);
        if (groupTabs.length === 0 && filter !== 'all') return null;
        return (
          <section key={group.id} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggleGroupCollapsed(group.id)}
                className="inline-flex items-center gap-2 text-base font-semibold accent-ring rounded-lg py-1"
              >
                {group.collapsed ? (
                  <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
                )}
                <span className={`w-2.5 h-2.5 rounded-full ${GROUP_DOT[group.color]}`} aria-hidden="true" />
                <span>{group.name}</span>
                <span className="text-xs font-normal text-[var(--ink-muted)] tabular-nums">
                  {groupTabs.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNewTab(false, group.id)}
                className="text-xs font-medium accent-text hover:underline whitespace-nowrap shrink-0"
              >
                Add tab to group
              </button>
            </div>
            {!group.collapsed &&
              (groupTabs.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)] py-3 px-4 rounded-xl border border-dashed border-[var(--border-subtle)]">
                  No tabs assigned to this group yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {groupTabs.map(renderTabCard)}
                </div>
              ))}
          </section>
        );
      })}

      {/* Ungrouped tabs */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Layers className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
          <span>Ungrouped tabs</span>
        </h2>
        {ungroupedTabs.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)] py-4">
            No {filter === 'all' ? '' : filter + ' '}ungrouped tabs open.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {ungroupedTabs.map(renderTabCard)}
          </div>
        )}
      </section>

      {/* Recently closed tabs */}
      <section className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
          <span>Recently closed tabs</span>
        </h2>
        {closedTabs.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            Closed standard tabs appear here for quick session restore. Private tabs are never saved.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)]">
            {closedTabs.map((item) => (
              <li key={`${item.id}-${item.closedAt}`} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{item.title}</div>
                  <div className="text-xs text-[var(--ink-muted)] font-mono truncate">{item.url}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreClosed(item.id)}
                  className="px-3.5 py-2 min-h-[38px] rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--surface-alt)] text-xs font-medium whitespace-nowrap shrink-0 accent-ring"
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
