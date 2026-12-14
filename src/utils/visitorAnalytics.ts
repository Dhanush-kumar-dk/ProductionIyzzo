/**
 * Real visitor analytics for the admin dashboard.
 *
 * Each page view on yearnit.in sends a tiny beacon to /api/visit with a random id this
 * browser made up (no IP, URL or personal data). The server counts unique visitors and
 * page views per day in public.site_visits; the dashboard reads them back through
 * /api/admin?action=stats. (This replaces the old per-browser localStorage numbers,
 * which were generated, not measured.)
 */
import { API_BASE_URL } from "../config/api";
import type { AdminStats } from "../admin/adminApi";

export interface DailyViewerRecord {
  date: string; // "YYYY-MM-DD" (India time)
  label: string; // "08 Nov"
  shortDay: string; // "Sun"
  fullDate: string; // "Sunday, 08 Nov 2026"
  uniqueViewers: number;
  pageViews: number;
}

export interface ViewerSummaryStats {
  totalUniqueViewers: number;
  totalPageViews: number;
  todayUniqueViewers: number;
  todayPageViews: number;
  avgDailyViewers: number;
  peakDay: { date: string; label: string; viewers: number };
  growthRatePercent: number | null; // null when there is no earlier traffic to compare with
}

const VISITOR_KEY = "yn_vid";
const LEGACY_FAKE_KEY = "yearnit_daily_viewer_stats_v1";
const COUNTED_HOSTS = new Set(["yearnit.in", "www.yearnit.in"]);
const SKIPPED_PATHS = ["/admin", "/profile", "/account"];

function visitorId(): string | null {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID().replace(/-/g, "")
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    localStorage.removeItem(LEGACY_FAKE_KEY);
    return id;
  } catch {
    return null; // storage blocked: don't count rather than count every view as a new visitor
  }
}

/** Counts this page view (called by trackPageView on every route change). */
export function recordDailyVisit(pagePath?: string): void {
  if (typeof window === "undefined") return;
  if (!COUNTED_HOSTS.has(window.location.hostname)) return; // no dev/preview traffic
  const path = pagePath || window.location.pathname;
  if (SKIPPED_PATHS.some((p) => path.startsWith(p))) return; // admins checking stats aren't visitors
  const v = visitorId();
  if (!v) return;

  const url = `${API_BASE_URL}/api/visit`;
  const body = JSON.stringify({ v });
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) return;
  } catch {
    // fall through to fetch
  }
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
}

function dateParts(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return {
    label: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    shortDay: d.toLocaleDateString("en-IN", { weekday: "short" }),
    fullDate: d.toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short", year: "numeric" }),
  };
}

/** Chart rows from the server's per-day series. */
export function recordsFromStats(stats: AdminStats | null): DailyViewerRecord[] {
  return (stats?.daily ?? []).map((d) => ({
    date: d.day,
    ...dateParts(d.day),
    uniqueViewers: Number(d.visitors) || 0,
    pageViews: Number(d.views) || 0,
  }));
}

export function summarizeRecords(records: DailyViewerRecord[], stats: AdminStats | null): ViewerSummaryStats {
  let totalPageViews = 0;
  let sumDaily = 0;
  let peakDay = { date: "", label: "—", viewers: 0 };
  for (const r of records) {
    totalPageViews += r.pageViews;
    sumDaily += r.uniqueViewers;
    if (r.uniqueViewers > peakDay.viewers) peakDay = { date: r.date, label: r.label, viewers: r.uniqueViewers };
  }
  const today = records[records.length - 1];
  const half = Math.floor(records.length / 2);
  const first = records.slice(0, half).reduce((s, r) => s + r.uniqueViewers, 0);
  const second = records.slice(half).reduce((s, r) => s + r.uniqueViewers, 0);

  return {
    // Distinct people across the whole range (one person on 3 days counts once).
    totalUniqueViewers: stats?.visitors.range_unique ?? sumDaily,
    totalPageViews,
    todayUniqueViewers: today?.uniqueViewers ?? 0,
    todayPageViews: today?.pageViews ?? 0,
    avgDailyViewers: records.length ? Math.round(sumDaily / records.length) : 0,
    peakDay,
    growthRatePercent: first > 0 ? Number((((second - first) / first) * 100).toFixed(1)) : null,
  };
}
