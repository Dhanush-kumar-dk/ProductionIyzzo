import { useState } from "react";
import { UserNotifications } from "./types";
import {
  BellAlertIcon,
  TagIcon,
  NewspaperIcon,
  ShieldCheckIcon,
  SparklesIcon,
  DevicePhoneMobileIcon,
} from "@heroicons/react/24/outline";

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
    <div className="space-y-8 animate-fade-in font-sans">
      <div>
        <h2 className="text-h2 font-bold text-ink tracking-tight">Notification channels</h2>
        <p className="text-caption text-ink-muted mt-1">
          Choose which notifications you receive via email and in-app banners. Never miss an all-time low price.
        </p>
      </div>

      {/* Email Notifications Group */}
      <div className="yn-card p-6 space-y-4">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3 flex items-center gap-2">
          <BellAlertIcon className="w-5 h-5 text-action" />
          Email notifications
        </h3>

        <div className="divide-y divide-border">
          {/* Price Drops */}
          <div className="py-4 flex items-center justify-between first:pt-0">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-lg bg-brand-tint text-action mt-0.5">
                <TagIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-label font-bold text-ink block">Wishlist price drop alerts</span>
                <p className="text-caption text-ink-muted mt-0.5 leading-relaxed">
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
              <div className="w-11 h-6 bg-surface-sunken border border-border-control rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-border-control after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-action" />
            </label>
          </div>

          {/* Weekly Deals Digest */}
          <div className="py-4 flex items-center justify-between">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-lg bg-info-bg text-info mt-0.5">
                <NewspaperIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-label font-bold text-ink block">Weekly curated deals digest</span>
                <p className="text-caption text-ink-muted mt-0.5 leading-relaxed">
                  A curated Saturday morning digest of top-rated tech reviews, buyer guide updates, and verified discounts.
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                checked={notifs.email_weekly_digest}
                onChange={() => toggle("email_weekly_digest")}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-surface-sunken border border-border-control rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-border-control after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-action" />
            </label>
          </div>

          {/* Account & Security Alerts */}
          <div className="py-4 flex items-center justify-between">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-lg bg-success-bg text-success mt-0.5">
                <ShieldCheckIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-label font-bold text-ink block">Account &amp; security alerts</span>
                <p className="text-caption text-ink-muted mt-0.5 leading-relaxed">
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
              <div className="w-11 h-6 bg-surface-sunken border border-border-control rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-border-control after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-action" />
            </label>
          </div>
        </div>
      </div>

      {/* In-App Notifications Group */}
      <div className="yn-card p-6 space-y-4">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3 flex items-center gap-2">
          <DevicePhoneMobileIcon className="w-5 h-5 text-action" />
          In-app &amp; push notifications
        </h3>

        <div className="divide-y divide-border">
          {/* Flash Sale Toasts */}
          <div className="py-4 flex items-center justify-between first:pt-0">
            <div className="flex items-start gap-3 pr-4">
              <div className="p-2 rounded-lg bg-brand-tint text-action mt-0.5">
                <SparklesIcon className="w-4 h-4" />
              </div>
              <div>
                <span className="text-label font-bold text-ink block">Flash deals &amp; lightning drops</span>
                <p className="text-caption text-ink-muted mt-0.5 leading-relaxed">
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
              <div className="w-11 h-6 bg-surface-sunken border border-border-control rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-surface after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:border-border-control after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-action" />
            </label>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-surface border border-border shadow-xs">
        <span className="text-caption text-ink-subtle">
          {isDirty ? "Unsaved notification changes" : "Notification settings up to date"}
        </span>
        <button
          type="button"
          disabled={!isDirty || isSaving}
          onClick={handleSave}
          className="yn-btn yn-btn--action"
        >
          {isSaving ? "Saving..." : "Save preferences"}
        </button>
      </div>
    </div>
  );
}
