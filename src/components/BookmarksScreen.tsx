import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  ExternalLink,
  FolderPlus,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BookmarkFolder, BookmarkItem } from '../types';

interface BookmarksScreenProps {
  folders: BookmarkFolder[];
  bookmarks: BookmarkItem[];
  onNavigate: (url: string) => void;
  onAddBookmark: (title: string, url: string, folderId?: string) => void;
  onUpdateBookmark: (id: string, patch: Partial<BookmarkItem>) => void;
  onDeleteBookmark: (id: string) => void;
  onAddFolder: (name: string) => void;
  onDeleteFolder: (id: string) => void;
  onExportHtml: () => void;
  onExportJson: () => void;
  onImportText: (raw: string) => number;
}

export const BookmarksScreen: React.FC<BookmarksScreenProps> = ({
  folders,
  bookmarks,
  onNavigate,
  onAddBookmark,
  onUpdateBookmark,
  onDeleteBookmark,
  onAddFolder,
  onDeleteFolder,
  onExportHtml,
  onExportJson,
  onImportText,
}) => {
  const [activeFolderId, setActiveFolderId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bmTitle, setBmTitle] = useState('');
  const [bmUrl, setBmUrl] = useState('');
  const [bmFolder, setBmFolder] = useState(folders[0]?.id ?? '');
  const [bmError, setBmError] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookmarks.filter((b) => {
      if (activeFolderId !== 'all' && b.folderId !== activeFolderId) return false;
      if (!q) return true;
      return b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q);
    });
  }, [bookmarks, activeFolderId, search]);

  const openNewModal = () => {
    setEditingId(null);
    setBmTitle('');
    setBmUrl('');
    setBmFolder(activeFolderId !== 'all' ? activeFolderId : folders[0]?.id ?? '');
    setBmError('');
    setShowAddForm(true);
  };

  const openEditModal = (bm: BookmarkItem) => {
    setEditingId(bm.id);
    setBmTitle(bm.title);
    setBmUrl(bm.url);
    setBmFolder(bm.folderId);
    setBmError('');
    setShowAddForm(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bmTitle.trim() || !bmUrl.trim()) {
      setBmError('Both title and URL are required.');
      return;
    }
    if (editingId) {
      onUpdateBookmark(editingId, {
        title: bmTitle.trim(),
        url: bmUrl.trim(),
        folderId: bmFolder,
      });
    } else {
      onAddBookmark(bmTitle.trim(), bmUrl.trim(), bmFolder);
    }
    setShowAddForm(false);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onImportText(text);
    e.target.value = '';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Bookmarks</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
            {bookmarks.length} saved sites · {folders.length} folders
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
            <span>Add bookmark</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".html,.htm,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={onExportHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export HTML</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Folders sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-3 space-y-1">
            <button
              type="button"
              onClick={() => setActiveFolderId('all')}
              className={`w-full flex items-center justify-between px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-left transition-colors ${
                activeFolderId === 'all' ? 'accent-soft-bg' : 'hover:bg-[var(--surface-alt)]'
              }`}
            >
              <span>All bookmarks</span>
              <span className="text-xs tabular-nums opacity-75">{bookmarks.length}</span>
            </button>
            {folders.map((folder) => {
              const count = bookmarks.filter((b) => b.folderId === folder.id).length;
              return (
                <div key={folder.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(folder.id)}
                    className={`flex-1 min-w-0 flex items-center justify-between px-3 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-left transition-colors ${
                      activeFolderId === folder.id
                        ? 'accent-soft-bg'
                        : 'hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <span className="truncate">{folder.name}</span>
                    <span className="text-xs tabular-nums opacity-75 ml-2">{count}</span>
                  </button>
                  {folders.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteFolder(folder.id);
                        if (activeFolderId === folder.id) setActiveFolderId('all');
                      }}
                      aria-label={`Delete folder ${folder.name}`}
                      className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-red-600 hover:bg-[var(--surface-alt)] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFolderName.trim()) return;
              onAddFolder(newFolderName);
              setNewFolderName('');
            }}
            className="flex gap-2"
          >
            <label htmlFor="new-bm-folder" className="sr-only">
              New bookmark folder name
            </label>
            <input
              id="new-bm-folder"
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder"
              className="flex-1 min-w-0 px-3 py-2 min-h-[42px] rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] text-sm outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              aria-label="Create bookmark folder"
              className="p-2.5 min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]"
            >
              <FolderPlus className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </aside>

        {/* Bookmarks list */}
        <section className="lg:col-span-9 space-y-4">
          <div className="flex items-center gap-2 px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] min-h-[44px]">
            <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
            <label htmlFor="bookmark-search" className="sr-only">
              Search bookmarks
            </label>
            <input
              id="bookmark-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bookmarks by title or URL"
              className="flex-1 bg-transparent text-sm py-2 outline-none"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-10 text-center">
              <p className="text-sm text-[var(--ink-muted)] mb-4">
                No bookmarks match the current folder or search filter.
              </p>
              <button
                type="button"
                onClick={openNewModal}
                className="px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium"
              >
                Add first bookmark
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
              {filtered.map((bm) => {
                const folderName = folders.find((f) => f.id === bm.folderId)?.name ?? 'General';
                return (
                  <li key={bm.id} className="flex items-center justify-between gap-4 p-4">
                    <button
                      type="button"
                      onClick={() => onNavigate(bm.url)}
                      className="flex-1 min-w-0 text-left group accent-ring rounded-lg"
                    >
                      <div className="text-sm font-semibold truncate group-hover:underline">
                        {bm.title}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] mt-0.5 truncate">
                        <span className="font-mono">{bm.url}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{folderName}</span>
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigate(bm.url)}
                        aria-label={`Open ${bm.title}`}
                        className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]"
                      >
                        <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(bm)}
                        aria-label={`Edit ${bm.title}`}
                        className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBookmark(bm.id)}
                        aria-label={`Delete ${bm.title}`}
                        className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-600 hover:bg-[var(--surface-alt)]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Add / Edit modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit bookmark' : 'Add bookmark'}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="Close bookmark dialog"
                className="p-2 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-alt)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="bm-title" className="block text-sm font-medium mb-1">
                  Title
                </label>
                <input
                  id="bm-title"
                  type="text"
                  value={bmTitle}
                  onChange={(e) => setBmTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="bm-url" className="block text-sm font-medium mb-1">
                  URL
                </label>
                <input
                  id="bm-url"
                  type="text"
                  value={bmUrl}
                  onChange={(e) => setBmUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm font-mono outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="bm-folder" className="block text-sm font-medium mb-1">
                  Folder
                </label>
                <select
                  id="bm-folder"
                  value={bmFolder}
                  onChange={(e) => setBmFolder(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm outline-none"
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              {bmError && <p className="text-xs text-red-600">{bmError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-alt)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium"
                >
                  Save bookmark
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
