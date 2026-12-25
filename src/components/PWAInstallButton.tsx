import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'compact';
  onDownloadAndroidZip?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
  onDownloadAndroidZip,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 min-h-[42px] rounded-xl accent-bg text-white text-sm font-medium transition-colors whitespace-nowrap accent-ring"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Install app</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl accent-bg text-white text-xs font-medium whitespace-nowrap shrink-0 accent-ring"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Install</span>
        </button>
      )}

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
          >
          <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-6 shadow-xl space-y-5 text-[var(--ink)]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl accent-soft-bg flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="pwa-install-guide-title" className="text-lg font-semibold leading-tight">
                    Install DriveWeb Pro
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    Add to your phone home screen or build the Android APK
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-2 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-alt)] accent-ring"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-sm text-[var(--ink-muted)] leading-relaxed">
                <div className="font-semibold text-[var(--ink)]">On iPhone / iPad (Safari)</div>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>Open the shared app URL directly in Safari.</li>
                  <li>Tap the Share button in the browser toolbar.</li>
                  <li>Scroll down and tap Add to Home Screen.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-2 text-sm text-[var(--ink-muted)] leading-relaxed">
                <div className="font-semibold text-[var(--ink)]">
                  On Android (Chrome / Edge)
                </div>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>Open the shared DriveWeb Pro link in Chrome on your phone.</li>
                  <li>Tap the three-dot browser menu in the top-right corner.</li>
                  <li>Tap Install app or Add to Home screen to install it like a standalone app.</li>
                </ol>
              </div>
            )}

            {onDownloadAndroidZip && (
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
                <div className="text-xs text-[var(--ink-muted)]">
                  Need a native APK / AAB file? Download the Kotlin &amp; Jetpack Compose project
                  and build it in Android Studio with <code className="font-mono">./gradlew assembleRelease</code>.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onDownloadAndroidZip();
                    setShowGuide(false);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-alt)] hover:opacity-90 text-sm font-medium accent-ring"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download Android Studio ZIP</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 min-h-[44px] rounded-xl accent-bg text-white text-sm font-medium accent-ring"
            >
              Got it
            </button>
          </div>
        </div>,
          document.body
        )}
    </>
  );
};
