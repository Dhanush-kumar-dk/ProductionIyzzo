import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { updateConsent, CONSENT_STORAGE_KEY } from "../utils/tracking";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!stored) {
      const timer = setTimeout(() => setIsVisible(true), 1200);
      return () => clearTimeout(timer);
    }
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
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-modal bg-surface rounded-xl p-5 shadow-xl border border-border text-ink font-sans animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-info-bg text-info rounded-lg flex-shrink-0">
          <ShieldCheckIcon className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h4 className="text-title-card text-ink">
            Privacy &amp; analytics consent
          </h4>
          <p className="text-caption text-ink-muted leading-relaxed">
            We use cookies and analytics to measure site performance and improve price-drop alerts. Review our{" "}
            <Link to="/privacy-policy" className="text-link underline font-medium">
              privacy notice
            </Link>.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 mt-4 pt-3 border-t border-border">
        <button
          type="button"
          onClick={handleAccept}
          className="yn-btn yn-btn--action flex-1"
        >
          Accept all
        </button>
        <button
          type="button"
          onClick={handleDecline}
          className="yn-btn bg-surface-sunken hover:bg-border/50 text-ink border border-border-control"
        >
          Essential only
        </button>
      </div>
    </div>
  );
}
