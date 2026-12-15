import { useEffect, useState } from "react";
import { UserNotifications } from "./types";
import { fetchConsent, saveMarketingChoice } from "../../utils/consent";
import {
  BellAlertIcon,
  TagIcon,
  NewspaperIcon,
  ShieldCheckIcon,
  SparklesIcon,
  DevicePhoneMobileIcon,
} from "@heroicons/react/24/solid";

interface NotificationsTabProps {
  notifications: UserNotifications;
  onUpdateNotifications: (updated: UserNotifications) => Promise<boolean>;
  showToast: (type: "success" | "error" | "info", message: string) => void;
}

export default function NotificationsTab({
  notifications,
  onUpdateNotifications,
  showToast,
}: NotificationsTabProps) {
  const [notifs, setNotifs] = useState<UserNotifications>(notifications);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = JSON.stringify(notifs) !== JSON.stringify(notifications);

  // Marketing emails are a DPDP consent of their own: read from and saved to the consent
  // record (/api/consent), immediately, so withdrawing is one click.
  const [marketing, setMarketing] = useState<boolean | null>(null);
  const [marketingSaving, setMarketingSaving] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchConsent()
      .then((c) => alive && setMarketing(c?.marketing ?? false))
      .catch(() => alive && setMarketing(false));
    return () => {
      alive = false;
    };
  }, []);

  const toggleMarketing = async () => {
    if (marketing === null || marketingSaving) return;
    const next = !marketing;
    setMarketingSaving(true);
    try {
      const saved = await saveMarketingChoice(next);
      setMarketing(saved.marketing);
      showToast("success", next ? "You'll get deal and offer emails." : "Marketing emails turned off. We've stopped sending them.");
    } catch {
      showToast("error", "Couldn't save your marketing choice. Please try again.");
    } finally {
      setMarketingSaving(false);
    }
  };

  const toggle = (key: keyof UserNotifications) => {
    setNotifs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    const ok = await onUpdateNotifications(notifs);
    setIsSaving(false);
    if (ok) {
      showToast("success", "Notification preferences saved!");
    } else {
      showToast("error", "Failed to update notifications.");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-poppins">
      <div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">Notification Channels</h2>
        <p className="text-xs text-slate-500 mt-1">
          Choose which notifications you receive via email and in-app banners. Never miss an all-time low price.
        </p>
      </div>

      {/* Email Notifications Group */}
      <div className="p-6 rounded-2xl bg-white border border-slate-100 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
          <BellAlertIcon className="w-4 h-4 text-yn-ink" />
          Email Notifications
        </h3>

        <div className="divide-y divide-slate-100">
          {/* Price Drops */}
          <div className="py-4 flex items-center justify-between first:pt-0">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-xl bg-yn-sunken text-yn-ink mt-0.5">
                <TagIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">Wishlist Price Drop Alerts</span>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Instant alert when any item in your saved wishlist drops below your target price or hits an all-time low.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                checked={notifs.email_price_alerts}
                onChange={() => toggle("email_price_alerts")}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yn-action" />
            </label>
          </div>

          {/* Weekly Deals Digest */}
          <div className="py-4 flex items-center justify-between">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-xl bg-yn-sunken text-yn-ink mt-0.5">
                <NewspaperIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">Deals &amp; offers (marketing emails)</span>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Curated deals, buyer-guide updates and offers. Optional; saved straight away and you can switch it off any time.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <span className="sr-only">Marketing emails</span>
              <input
                type="checkbox"
                checked={marketing === true}
                disabled={marketing === null || marketingSaving}
                onChange={toggleMarketing}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yn-action" />
            </label>
          </div>

          {/* Account & Security Alerts */}
          <div className="py-4 flex items-center justify-between">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 mt-0.5">
                <ShieldCheckIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">Account &amp; Security Alerts</span>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Crucial notices regarding password modifications, unusual login locations, and data privacy requests.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                checked={notifs.email_security}
                onChange={() => toggle("email_security")}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yn-action" />
            </label>
          </div>
        </div>
      </div>

      {/* In-App Notifications Group */}
      <div className="p-6 rounded-2xl bg-white border border-slate-100 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
          <DevicePhoneMobileIcon className="w-4 h-4 text-yn-ink" />
          In-App &amp; Push Notifications
        </h3>

        <div className="divide-y divide-slate-100">
          {/* Flash Sale Toasts */}
          <div className="py-4 flex items-center justify-between first:pt-0">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-xl bg-yn-sunken text-yn-ink mt-0.5">
                <SparklesIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 block">Flash Deals &amp; Lightning Drops</span>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Real-time toasts on the site when flash vouchers or limited-quantity Amazon discounts go live.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                checked={notifs.in_app_deals}
                onChange={() => toggle("in_app_deals")}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yn-action" />
            </label>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-slate-100 shadow-xs">
        <span className="text-xs text-slate-400">
          {isDirty ? "Unsaved notification changes" : "Notification settings up to date"}
        </span>
        <button
          type="button"
          disabled={!isDirty || isSaving}
          onClick={handleSave}
          className={`px-6 py-2.5 rounded-xl font-bold text-xs transition shadow-md ${
            !isDirty || isSaving
              ? "bg-slate-100 text-slate-400 cursor-not-allowed shadow-none"
              : "bg-yn-action text-white active:scale-95 hover:bg-yn-action-hover"
          }`}
        >
          {isSaving ? "Saving..." : "Save Preferences"}
        </button>
      </div>
    </div>
  );
}
