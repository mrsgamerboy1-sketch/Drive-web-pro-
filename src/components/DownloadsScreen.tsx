import React, { useState } from 'react';
import {
  Download,
  FileText,
  FolderOpen,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { DownloadItem } from '../types';
import { formatBytes } from '../utils/browserEngine';

interface DownloadsScreenProps {
  downloads: DownloadItem[];
  directory: string;
  onPauseResume: (id: string) => void;
  onCancel: (id: string) => void;
  onDelete: (id: string) => void;
  onSaveBlob: (item: DownloadItem) => void;
  onEnqueueCustom: (filename: string, url: string) => void;
  onExportProjectZip: () => void;
}

export const DownloadsScreen: React.FC<DownloadsScreenProps> = ({
  downloads,
  directory,
  onPauseResume,
  onCancel,
  onDelete,
  onSaveBlob,
  onEnqueueCustom,
  onExportProjectZip,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [previewItem, setPreviewItem] = useState<DownloadItem | null>(null);

  const totalBytes = downloads.reduce((sum, d) => sum + (d.status === 'completed' ? d.sizeBytes : 0), 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const rawName = trimmed.split('/').pop()?.split('?')[0] || `download-${Date.now()}.bin`;
    onEnqueueCustom(rawName, trimmed);
    setUrlInput('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Downloads</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
            {downloads.length} items · {formatBytes(totalBytes)} saved · Scoped storage: {directory}
          </p>
        </div>
        <button
          type="button"
          onClick={onExportProjectZip}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download Android Project ZIP</span>
        </button>
      </div>

      {/* Add URL download */}
      <form
        onSubmit={handleAdd}
        className="flex flex-col sm:flex-row gap-2 p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)]"
      >
        <label htmlFor="download-url-input" className="sr-only">
          File URL to download
        </label>
        <input
          id="download-url-input"
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://example.com/report.pdf"
          className="flex-1 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] text-sm font-mono outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          className="px-5 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-alt)] hover:opacity-85 text-sm font-medium whitespace-nowrap shrink-0"
        >
          Queue download
        </button>
      </form>

      {downloads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-12 text-center">
          <p className="text-sm text-[var(--ink-muted)]">
            No downloads yet. Download the Android Studio ZIP or queue a supported file URL above.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)]">
          {downloads.map((item) => {
            const pct =
              item.sizeBytes > 0
                ? Math.min(100, Math.round((item.downloadedBytes / item.sizeBytes) * 100))
                : 0;
            return (
              <li key={item.id} className="p-4 sm:p-5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold font-mono truncate">
                      <FileText className="w-4 h-4 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.filename}</span>
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
                      <span className="capitalize font-medium text-[var(--ink)]">{item.status}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {formatBytes(item.downloadedBytes)} / {formatBytes(item.sizeBytes)}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono">{item.mimeType}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {item.status === 'downloading' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onPauseResume(item.id)}
                          aria-label={`Pause download ${item.filename}`}
                          className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-alt)]"
                        >
                          <Pause className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancel(item.id)}
                          aria-label={`Cancel download ${item.filename}`}
                          className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-alt)] text-red-600"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                    {item.status === 'paused' && (
                      <button
                        type="button"
                        onClick={() => onPauseResume(item.id)}
                        aria-label={`Resume download ${item.filename}`}
                        className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-alt)] accent-text"
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                    {(item.status === 'failed' || item.status === 'canceled') && (
                      <button
                        type="button"
                        onClick={() => onPauseResume(item.id)}
                        aria-label={`Retry download ${item.filename}`}
                        className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-alt)] accent-text"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                    {item.status === 'completed' && (
                      <>
                        {item.payloadContent && (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            aria-label={`Preview ${item.filename}`}
                            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-alt)]"
                          >
                            <FolderOpen className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                        {(item.payloadContent || item.payloadKind === 'zip' || item.payloadKind === 'wav') && (
                          <button
                            type="button"
                            onClick={() => onSaveBlob(item)}
                            aria-label={`Save ${item.filename} again`}
                            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-alt)] accent-text"
                          >
                            <Download className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Remove ${item.filename} from download history`}
                      className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-600 hover:bg-[var(--surface-alt)]"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {item.status !== 'completed' && (
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        item.status === 'canceled' || item.status === 'failed'
                          ? 'bg-red-500'
                          : item.status === 'paused'
                          ? 'bg-amber-500'
                          : 'accent-bg'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
              <div className="min-w-0">
                <h2 className="text-base font-semibold font-mono truncate">{previewItem.filename}</h2>
                <div className="text-xs text-[var(--ink-muted)]">{previewItem.mimeType}</div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close file preview"
                className="p-2 rounded-lg hover:bg-[var(--surface-alt)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <pre className="p-5 max-h-[60vh] overflow-auto text-xs font-mono leading-relaxed bg-[var(--canvas)]">
              {previewItem.payloadContent}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
