import React, { useMemo, useState } from 'react';
import { Lock, Search, Trash2, AlertTriangle } from 'lucide-react';
import { HistoryItem, HistoryRetentionDays } from '../types';
import { groupHistoryByDay } from '../utils/browserEngine';

interface HistoryScreenProps {
  history: HistoryItem[];
  retentionDays: HistoryRetentionDays;
  onUpdateRetention: (days: HistoryRetentionDays) => void;
  onNavigate: (url: string) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  history,
  retentionDays,
  onUpdateRetention,
  onNavigate,
  onDeleteItem,
  onClearAll,
}) => {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (h) => h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q)
    );
  }, [history, search]);

  const groups = useMemo(() => groupHistoryByDay(filtered), [filtered]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">History</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
            {history.length} recorded visits · Private tabs are never stored
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="history-retention" className="text-xs text-[var(--ink-muted)]">
            Retention:
          </label>
          <select
            id="history-retention"
            value={retentionDays}
            onChange={(e) => onUpdateRetention(Number(e.target.value) as HistoryRetentionDays)}
            className="px-3 py-2 min-h-[42px] rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] text-sm outline-none"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
            <option value={3650}>Forever</option>
          </select>
          <button
            type="button"
            onClick={onClearAll}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 disabled:opacity-40 text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear all</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] min-h-[44px]">
        <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
        <label htmlFor="history-search" className="sr-only">
          Search browsing history
        </label>
        <input
          id="history-search"
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search visited pages"
          className="flex-1 bg-transparent text-sm py-2 outline-none"
        />
      </div>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-12 text-center">
          <p className="text-sm text-[var(--ink-muted)]">
            {search.trim()
              ? 'No history entries match your search.'
              : 'Your browsing history is empty.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.label} className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[var(--ink-muted)]">{group.label}</h2>
              <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
                {group.items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-4 p-4">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.url)}
                      className="flex-1 min-w-0 text-left group accent-ring rounded-lg"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold truncate group-hover:underline">
                        {item.isSecure ? (
                          <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">{item.title}</span>
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] mt-0.5 truncate tabular-nums">
                        <span className="font-mono">{item.url}</span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {new Date(item.visitedAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {item.trackersBlocked > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{item.trackersBlocked} trackers blocked</span>
                          </>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete history item ${item.title}`}
                      className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-600 hover:bg-[var(--surface-alt)] shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
