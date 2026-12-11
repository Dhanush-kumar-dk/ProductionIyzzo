import React from "react";
import { ProfileTabId } from "./types";
import {
  UserCircleIcon,
  ShieldCheckIcon,
  AdjustmentsHorizontalIcon,
  BellAlertIcon,
  BanknotesIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";

interface ProfileLayoutProps {
  activeTab: ProfileTabId;
  onTabChange: (tab: ProfileTabId) => void;
  showBilling?: boolean;
  children: React.ReactNode;
}

export default function ProfileLayout({
  activeTab,
  onTabChange,
  showBilling = true,
  children,
}: ProfileLayoutProps) {
  const tabs = [
    {
      id: "profile" as ProfileTabId,
      label: "Public Profile",
      icon: UserCircleIcon,
      desc: "Avatar, username & social links",
    },
    {
      id: "security" as ProfileTabId,
      label: "Account & Security",
      icon: ShieldCheckIcon,
      desc: "Password, 2FA & sessions",
    },
    {
      id: "preferences" as ProfileTabId,
      label: "Preferences",
      icon: AdjustmentsHorizontalIcon,
      desc: "Theme, timezone & language",
    },
    {
      id: "notifications" as ProfileTabId,
      label: "Notifications",
      icon: BellAlertIcon,
      desc: "Price drops & email digests",
    },
    ...(showBilling
      ? [
          {
            id: "billing" as ProfileTabId,
            label: "Billing & Wallet",
            icon: BanknotesIcon,
            desc: "Cashback balance & UPI payouts",
          },
        ]
      : []),
  ];

  return (
    <div className="yn-container py-8 font-sans">
      {/* Mobile Top Tabs (Horizontal Scrollbar on Small Devices) */}
      <div className="lg:hidden mb-6 -mx-3 px-3 overflow-x-auto no-scrollbar pb-2">
        <div className="flex items-center gap-2 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-2 px-3.5 min-h-[44px] rounded-lg text-label font-semibold transition whitespace-nowrap shadow-xs ${
                  isActive
                    ? "bg-surface-inverse text-ink-inverse"
                    : "bg-surface text-ink-muted hover:bg-surface-sunken border border-border-control"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-brand" : "text-ink-subtle"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Layout Grid (Left Sidebar + Right Content Area) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sticky Sidebar */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-24">
          <div className="yn-card p-3 space-y-1">
            <div className="px-3 py-2.5 mb-1">
              <span className="yn-overline font-bold text-ink-subtle block">
                User settings
              </span>
            </div>

            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`w-full flex items-center justify-between p-3 min-h-[44px] rounded-lg transition text-left group ${
                    isActive
                      ? "bg-surface-inverse text-ink-inverse shadow-xs"
                      : "text-ink-muted hover:bg-surface-sunken hover:text-ink"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-lg flex-shrink-0 transition ${
                        isActive
                          ? "bg-surface-inverse-raised text-brand"
                          : "bg-surface-sunken text-ink-muted group-hover:text-ink"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <span className="text-label font-bold block truncate">{tab.label}</span>
                      <span
                        className={`text-caption block truncate mt-0.5 ${
                          isActive ? "text-ink-inverse-muted" : "text-ink-subtle"
                        }`}
                      >
                        {tab.desc}
                      </span>
                    </div>
                  </div>
                  <ChevronRightIcon
                    className={`w-4 h-4 flex-shrink-0 transition-transform ${
                      isActive ? "text-brand translate-x-0.5" : "text-ink-subtle group-hover:translate-x-0.5"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Quick Help Card */}
          <div className="mt-4 p-4 rounded-xl bg-brand-tint border border-border shadow-xs">
            <h5 className="text-label font-bold text-ink">Need account help?</h5>
            <p className="text-caption text-ink-muted mt-1 leading-relaxed">
              Contact Yearnit support or explore verified cashback guidelines in our buyer disclosure policy.
            </p>
            <a
              href="/contact"
              className="inline-block mt-2 text-caption font-bold text-action hover:underline"
            >
              Get in touch →
            </a>
          </div>
        </aside>

        {/* Right Dynamic Tab Content */}
        <main className="lg:col-span-8 xl:col-span-9 min-w-0">{children}</main>
      </div>
    </div>
  );
}
