import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderTree } from 'lucide-react';
import { ANDROID_PROJECT_FILES } from '../data/androidProjectFiles';
import { ASSETS } from '../data/seedData';
import { triggerBlobDownload } from '../utils/zipBuilder';

interface AboutBlueprintScreenProps {
  onExportProjectZip: () => void;
}

export const AboutBlueprintScreen: React.FC<AboutBlueprintScreenProps> = ({
  onExportProjectZip,
}) => {
  const [selectedPath, setSelectedPath] = useState(ANDROID_PROJECT_FILES[0].path);
  const [layerFilter, setLayerFilter] = useState<string>('All');
  const [copied, setCopied] = useState(false);

  const layers = useMemo(
    () => ['All', ...Array.from(new Set(ANDROID_PROJECT_FILES.map((f) => f.layer)))],
    []
  );

  const visibleFiles = useMemo(
    () =>
      layerFilter === 'All'
        ? ANDROID_PROJECT_FILES
        : ANDROID_PROJECT_FILES.filter((f) => f.layer === layerFilter),
    [layerFilter]
  );

  const activeFile =
    ANDROID_PROJECT_FILES.find((f) => f.path === selectedPath) ?? ANDROID_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingle = () => {
    const name = activeFile.path.split('/').pop() ?? 'file.txt';
    triggerBlobDownload(new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' }), name);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* About overview card */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-5">
          <img
            src={ASSETS.appEmblem}
            alt="DriveWeb Pro emblem"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover border border-[var(--border-subtle)] shrink-0"
          />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">About DriveWeb Pro</h1>
            <p className="text-sm text-[var(--ink-muted)] mt-1 max-w-2xl leading-relaxed">
              An interactive browser workspace and exportable Android Studio project blueprint built
              around Clean Architecture, MVVM, Jetpack Compose, Material 3, Room, DataStore, strict
              AndroidX WebView security, and official Android for Cars APIs.
            </p>
            <div className="text-xs text-[var(--ink-muted)] mt-2">
              {ANDROID_PROJECT_FILES.length} exportable Kotlin, Gradle, XML & test files · Release APK / AAB compilation requires local Android Studio SDK
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onExportProjectZip}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl accent-bg text-white text-sm font-medium whitespace-nowrap shrink-0 accent-ring"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download Android Studio ZIP</span>
        </button>
      </section>

      {/* Architecture file explorer */}
      <section className="space-y-4">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-[var(--ink-muted)]" aria-hidden="true" />
            <span>Kotlin & Compose project blueprint</span>
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {layers.map((layer) => (
              <button
                key={layer}
                type="button"
                onClick={() => setLayerFilter(layer)}
                className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  layerFilter === layer
                    ? 'accent-soft-bg'
                    : 'bg-[var(--surface-alt)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {layer}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden">
            <ul className="divide-y divide-[var(--border-subtle)] max-h-[560px] overflow-y-auto">
              {visibleFiles.map((file) => {
                const isSelected = file.path === activeFile.path;
                const shortName = file.path.split('/').pop();
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full text-left px-4 py-3 transition-colors ${
                        isSelected ? 'accent-soft-bg' : 'hover:bg-[var(--surface-alt)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-medium font-mono truncate">
                        <FileCode2 className="w-4 h-4 shrink-0 opacity-70" aria-hidden="true" />
                        <span className="truncate">{shortName}</span>
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] mt-0.5 truncate">
                        {file.layer}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-slate-950 text-slate-100 overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-900">
              <div className="min-w-0">
                <div className="text-xs font-mono text-white truncate">{activeFile.path}</div>
                <div className="text-xs text-slate-400 truncate mt-0.5">{activeFile.summary}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>File</span>
                </button>
              </div>
            </div>
            <pre className="p-4 sm:p-5 text-xs font-mono leading-relaxed overflow-auto max-h-[500px] flex-1">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};
