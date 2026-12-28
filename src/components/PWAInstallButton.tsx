import React, { useEffect, useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'drawer' | 'footer';
  tabIndex?: number;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'footer',
  tabIndex = 0,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  const buttonClasses =
    variant === 'drawer'
      ? 'inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-neutral-300 hover:text-white border border-white/20 hover:border-white/50 rounded-full px-3 py-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-1.5 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={() => {
          void install();
        }}
        aria-label="Install Stephanie Egharevba app on your device"
        className={buttonClasses}
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          tabIndex={tabIndex}
          onClick={() => setShowIOSGuide(true)}
          aria-label="How to install on iPhone or iPad"
          className={buttonClasses}
        >
          <Share className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install on iPhone or iPad"
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white border border-[#E6E4DD] p-6 text-[#141413] space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-3">
                <h2 className="font-display text-base font-bold text-[#141413]">
                  Add to Home Screen
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="rounded-lg p-1.5 text-[#575652] hover:bg-[#FAF9F6] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="space-y-2 text-xs sm:text-sm text-[#3F3E3A] leading-relaxed list-decimal pl-4">
                <li>
                  Tap the <strong>Share</strong> button in the Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-full bg-[#141413] py-2.5 text-xs font-semibold text-white hover:bg-[#3F3E3A] cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full border border-[#E6E4DD] bg-[#141413] px-4 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
      <span>Offline mode — viewing cached pages</span>
    </div>
  );
};
