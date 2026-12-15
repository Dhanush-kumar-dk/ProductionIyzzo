import { useState, useEffect } from "react";
import { updateConsent, CONSENT_STORAGE_KEY } from "../utils/tracking";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import { COOKIE_SETTINGS_EVENT } from "../utils/cookieSettings";

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!stored) {
      // Small delay so it doesn't cause layout shift or interrupt immediate LCP
      timer = setTimeout(() => setIsVisible(true), 1200);
    }
    const reopen = () => {
      setCurrent(localStorage.getItem(CONSENT_STORAGE_KEY));
      setIsVisible(true);
    };
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
    };
  }, []);

  const handleAccept = () => {
    updateConsent(true);
    setIsVisible(false);
  };

  const handleDecline = () => {
    updateConsent(false);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="cookie-title"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 bg-white/95 backdrop-blur-md rounded-2xl p-5 shadow-2xl border border-gray-200/80 text-gray-800 font-poppins transition-all duration-300 animate-fade-in"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 bg-yn-sunken text-yn-ink rounded-xl flex-shrink-0">
          <ShieldCheckIcon className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h4 id="cookie-title" className="text-sm font-bold text-gray-900">
            Cookies and ad tracking
          </h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            With your OK we use Meta Pixel, Google Analytics and Ads, and Microsoft Clarity to measure our ads and improve the site.
            "Essential only" keeps them off; the site works either way. You can change this any time from "Cookie settings" at the
            bottom of every page. See our{" "}
            <a href="/privacy-policy" className="text-yn-ink underline font-medium hover:text-yn-ink">
              Privacy notice
            </a>
            .
          </p>
          {current && (
            <p className="text-[11px] font-semibold text-gray-600">
              Current choice: {current === "granted" ? "accepted" : "essential only"}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 mt-4 pt-3 border-t border-gray-100">
        <button
          onClick={handleAccept}
          className="flex-1 py-2 px-3 bg-yn-action hover:bg-yn-action-hover text-white rounded-xl text-xs font-semibold shadow-sm transition"
        >
          Accept all
        </button>
        <button
          onClick={handleDecline}
          className="flex-1 py-2 px-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-semibold transition"
        >
          Essential only
        </button>
      </div>
    </div>
  );
}
