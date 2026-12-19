import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        data-testid="pwa-install-btn"
        className="cartoon-btn-sunny inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-bold whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>
    );
  }

  const modalMarkup =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <div className="cartoon-card w-full max-w-md bg-[#FFFBF2] p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/aistudio/Interlocking_Neon_Chat_Bubbles_94b33644.png"
                    alt="FLUENTIX app icon"
                    className="h-12 w-12 rounded-xl border-2 border-[#1E1B4B] object-cover shrink-0"
                  />
                  <div>
                    <h2
                      id="pwa-install-modal-title"
                      className="font-display text-xl font-bold text-[#1E1B4B]"
                    >
                      Install FLUENTIX on Phone
                    </h2>
                    <p className="text-xs font-semibold text-[#2563EB]">
                      Android &amp; iOS Home Screen App · Offline Ready
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label="Close mobile installation dialog"
                  className="rounded-lg border-2 border-[#1E1B4B] bg-white p-1.5 text-[#1E1B4B] hover:bg-slate-100 shrink-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-3 text-sm text-slate-700">
                <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-3.5 space-y-1.5">
                  <p className="font-display text-sm font-bold text-[#1E1B4B]">
                    Android (Chrome / Edge / Samsung Internet)
                  </p>
                  <p className="text-xs leading-relaxed">
                    1. Open the Shared App URL directly in <strong>Chrome</strong> on your phone.<br />
                    2. Tap the <strong>3-dot menu (⋮)</strong> and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.<br />
                    3. Android installs FLUENTIX as a standalone app with full offline support.
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#1E1B4B] bg-white p-3.5 space-y-1.5">
                  <p className="font-display text-sm font-bold text-[#1E1B4B] flex items-center gap-1.5">
                    <Share className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    <span>iPhone / iPad (iOS Safari)</span>
                  </p>
                  <p className="text-xs leading-relaxed">
                    1. Open the Shared App URL in <strong>Safari</strong>.<br />
                    2. Tap the <strong>Share</strong> icon in the Safari toolbar.<br />
                    3. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="cartoon-btn-primary w-full py-2.5 text-sm font-bold"
              >
                Got It
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuideModal(true)}
        data-testid="pwa-mobile-guide-btn"
        aria-label={isIOS ? 'Install FLUENTIX on iPhone or iPad' : 'Install FLUENTIX on Android or iOS'}
        className="cartoon-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
        <span className="hidden sm:inline">{isIOS ? 'Install iOS' : 'Get App'}</span>
      </button>
      {modalMarkup}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border-2 border-[#1E1B4B] bg-[#FEF08A] px-3.5 py-2 text-xs font-bold text-[#1E1B4B] shadow-[0_3px_0_#1E1B4B]"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
      <span>Offline Mode — Cached lessons &amp; local progress active</span>
    </div>
  );
};
