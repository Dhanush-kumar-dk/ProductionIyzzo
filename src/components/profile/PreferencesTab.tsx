import { useState } from "react";
import { UserPreferences } from "./types";
import { setThemePreference } from "../../utils/theme";
import {
  LanguageIcon,
  ClockIcon,
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/solid";

interface PreferencesTabProps {
  preferences: UserPreferences;
  onUpdatePreferences: (updated: UserPreferences) => Promise<boolean>;
  showToast: (type: "success" | "error" | "info", message: string) => void;
}

export default function PreferencesTab({
  preferences,
  onUpdatePreferences,
  showToast,
}: PreferencesTabProps) {
  const [prefs, setPrefs] = useState<UserPreferences>(preferences);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = JSON.stringify(prefs) !== JSON.stringify(preferences);

  const handleSave = async () => {
    setIsSaving(true);
    const ok = await onUpdatePreferences(prefs);
    setIsSaving(false);
    if (ok) {
      showToast("success", "Preferences saved successfully!");
    } else {
      showToast("error", "Failed to save preferences.");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div>
        <h2 className="text-h2 font-bold text-ink tracking-tight">Preferences &amp; localization</h2>
        <p className="text-caption text-ink-muted mt-1">
          Customize your interface language, regional timezone, display currency, and appearance theme.
        </p>
      </div>

      {/* Theme Appearance */}
      <div className="yn-card p-6 space-y-4">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3">Appearance theme</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Light Theme */}
          <button
            type="button"
            onClick={() => {
              setPrefs({ ...prefs, theme: "light" });
              setThemePreference("light");
            }}
            className={`flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition text-left text-caption font-bold ${
              prefs.theme === "light"
                ? "border-brand bg-brand-tint text-ink shadow-sm"
                : "border-border bg-surface-sunken hover:bg-border/40 text-ink-muted"
            }`}
          >
            <div className="w-12 h-12 rounded-lg bg-warning-bg text-warning flex items-center justify-center">
              <SunIcon className="w-6 h-6" />
            </div>
            <div className="text-center">
              <span className="block font-bold">Light mode</span>
              <span className="text-caption text-ink-subtle font-normal">Clean bright interface</span>
            </div>
            {prefs.theme === "light" && <CheckCircleIcon className="w-4 h-4 text-action mt-1" />}
          </button>

          {/* Dark Theme */}
          <button
            type="button"
            onClick={() => {
              setPrefs({ ...prefs, theme: "dark" });
              setThemePreference("dark");
            }}
            className={`flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition text-left text-caption font-bold ${
              prefs.theme === "dark"
                ? "border-brand bg-surface-inverse text-ink-inverse shadow-sm"
                : "border-border bg-surface-sunken hover:bg-border/40 text-ink-muted"
            }`}
          >
            <div className="w-12 h-12 rounded-lg bg-surface-inverse-raised text-brand-soft flex items-center justify-center">
              <MoonIcon className="w-6 h-6" />
            </div>
            <div className="text-center">
              <span className="block font-bold">Dark mode</span>
              <span className="text-caption text-ink-inverse-muted font-normal">Easy on the eyes at night</span>
            </div>
            {prefs.theme === "dark" && <CheckCircleIcon className="w-4 h-4 text-brand-soft mt-1" />}
          </button>

          {/* System Default */}
          <button
            type="button"
            onClick={() => {
              setPrefs({ ...prefs, theme: "system" });
              setThemePreference("system");
            }}
            className={`flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition text-left text-caption font-bold ${
              prefs.theme === "system"
                ? "border-brand bg-brand-tint text-ink shadow-sm"
                : "border-border bg-surface-sunken hover:bg-border/40 text-ink-muted"
            }`}
          >
            <div className="w-12 h-12 rounded-lg bg-info-bg text-info flex items-center justify-center">
              <ComputerDesktopIcon className="w-6 h-6" />
            </div>
            <div className="text-center">
              <span className="block font-bold">System default</span>
              <span className="text-caption text-ink-subtle font-normal">Sync with OS appearance</span>
            </div>
            {prefs.theme === "system" && <CheckCircleIcon className="w-4 h-4 text-action mt-1" />}
          </button>
        </div>
      </div>

      {/* Regional Settings */}
      <div className="yn-card p-6 space-y-5">
        <h3 className="text-h3 font-bold text-ink border-b border-border pb-3">Language &amp; region</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Language */}
          <div>
            <label className="block text-label font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <LanguageIcon className="w-4 h-4 text-action" />
              Interface language
            </label>
            <select
              value={prefs.language}
              onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}
              className="w-full text-body font-medium px-3.5 min-h-[44px] rounded-lg border border-border-control text-ink outline-none transition bg-surface"
            >
              <option value="en">English (India &amp; Global)</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="es">Español (Spanish)</option>
              <option value="de">Deutsch (German)</option>
            </select>
          </div>

          {/* Timezone */}
          <div>
            <label className="block text-label font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <ClockIcon className="w-4 h-4 text-action" />
              Timezone
            </label>
            <select
              value={prefs.timezone}
              onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })}
              className="w-full text-body font-medium px-3.5 py-2.5 min-h-[44px] rounded-lg border border-border-control text-ink outline-none transition bg-surface"
            >
              <option value="Asia/Kolkata">(GMT+05:30) India Standard Time (IST)</option>
              <option value="Asia/Dubai">(GMT+04:00) Gulf Standard Time</option>
              <option value="Europe/London">(GMT+00:00) London, UK</option>
              <option value="America/New_York">(GMT-05:00) Eastern Time (US &amp; Canada)</option>
              <option value="America/Los_Angeles">(GMT-08:00) Pacific Time (US &amp; Canada)</option>
              <option value="Asia/Singapore">(GMT+08:00) Singapore, Perth</option>
            </select>
          </div>

          {/* Currency */}
          <div>
            <label className="block text-label font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <CurrencyRupeeIcon className="w-4 h-4 text-action" />
              Primary display currency
            </label>
            <select
              value={prefs.currency || "INR"}
              onChange={(e) => setPrefs({ ...prefs, currency: e.target.value })}
              className="w-full text-body font-medium px-3.5 py-2.5 min-h-[44px] rounded-lg border border-border-control text-ink outline-none transition bg-surface"
            >
              <option value="INR">₹ INR (Indian Rupee)</option>
              <option value="USD">$ USD (US Dollar)</option>
              <option value="EUR">€ EUR (Euro)</option>
              <option value="GBP">£ GBP (British Pound)</option>
              <option value="AED">AED (UAE Dirham)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Save Button Bar */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-surface border border-border shadow-xs">
        <span className="text-caption text-ink-subtle">
          {isDirty ? "Unsaved preference changes" : "Preferences are up to date"}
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
