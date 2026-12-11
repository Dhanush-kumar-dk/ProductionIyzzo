import { FC, useState, useEffect } from "react";
import { ArrowDownTrayIcon, XMarkIcon, SparklesIcon } from "@heroicons/react/24/outline";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const STORAGE_KEY = "yearnit_pwa_dismissed_until";

export const InstallAppPrompt: FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSHint, setShowIOSHint] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes("android-app://");

    if (isStandalone) return;

    const dismissedUntil = localStorage.getItem(STORAGE_KEY);
    if (dismissedUntil && Date.now() < parseInt(dismissedUntil, 10)) return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/chrome|crios|fxios|edgios/.test(ua);
    setIsIOS(isIOSDevice && isSafari);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    let timer: ReturnType<typeof setTimeout> | null = null;
    if (isIOSDevice && isSafari) {
      timer = setTimeout(() => {
        setShowPrompt(true);
      }, 4000);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === "accepted") {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    } else if (isIOS) {
      setShowIOSHint(true);
    }
  };

  const handleDismiss = () => {
    const nextWeek = Date.now() + 7 * 24 * 60 * 60 * 1000;
    localStorage.setItem(STORAGE_KEY, nextWeek.toString());
    setShowPrompt(false);
    setShowIOSHint(false);
  };

  if (!showPrompt) return null;

  return (
    <aside
      aria-label="Install Yearnit app"
      className="fixed bottom-3 inset-x-3 sm:left-auto sm:right-6 sm:bottom-6 z-modal max-w-md bg-surface rounded-xl shadow-xl border border-border p-4 font-sans text-ink animate-fade-in"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-brand p-0.5 shadow-xs flex items-center justify-center flex-shrink-0">
            <img
              src="/pwa-192x192.png"
              alt="Yearnit app icon"
              className="w-full h-full object-cover rounded-md"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 yn-overline text-action bg-brand-tint px-2 py-0.5 rounded-full mb-1">
              <SparklesIcon className="w-3.5 h-3.5 text-action" />
              <span>Mobile app</span>
            </div>
            <h3 className="text-title-card text-ink">
              Install Yearnit on your device
            </h3>
            <p className="text-caption text-ink-muted mt-0.5">
              Instant launch · Offline ready · Zero clutter
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="p-1.5 text-ink-muted hover:text-ink rounded-lg hover:bg-surface-sunken transition cursor-pointer flex-shrink-0"
          aria-label="Dismiss app install banner"
        >
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>

      {showIOSHint ? (
        <div className="mt-3 p-3 bg-surface-sunken rounded-lg border border-border text-caption text-ink-muted space-y-1">
          <p className="font-semibold text-ink">Install on iOS Safari:</p>
          <p>
            1. Tap the <strong className="text-ink">Share</strong> button at the bottom of Safari.
          </p>
          <p>
            2. Scroll down and tap <strong className="text-ink">Add to Home Screen</strong>.
          </p>
          <button
            type="button"
            onClick={handleDismiss}
            className="mt-2 text-caption font-semibold text-action hover:underline block"
          >
            Got it, thanks
          </button>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={handleInstallClick}
            type="button"
            className="yn-btn yn-btn--action flex-1"
          >
            <ArrowDownTrayIcon className="w-4 h-4" />
            <span>Install app</span>
          </button>
          <button
            onClick={handleDismiss}
            type="button"
            className="yn-btn bg-surface-sunken hover:bg-border/50 text-ink border border-border-control"
          >
            Not now
          </button>
        </div>
      )}
    </aside>
  );
};

export default InstallAppPrompt;
