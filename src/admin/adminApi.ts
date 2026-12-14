import { useCallback, useEffect, useRef, useState } from "react";
import { auth } from "../firebase";
import { API_BASE_URL } from "../config/api";

/** Live dashboard numbers from GET /api/admin?action=stats (public.admin_dashboard_stats). */
export interface AdminStats {
  generated_at: string;
  users: { total: number; new_today: number; active_today: number; ids_free: number; ids_total: number };
  visitors: { active_now: number; today: number; views_today: number; range_unique: number; range_views: number };
  orders: { count: number; revenue: number; fees: number; items: number; month_revenue: number; month_fees: number };
  alerts: { active: number };
  daily: Array<{ day: string; visitors: number; views: number; signups: number; orders: number; revenue: number; fees: number }>;
}

/** One signed-in user, from GET /api/admin?action=users. */
export interface AdminUserRow {
  uniqueNo: string;
  trackingId: string;
  email: string | null;
  firstLogin: string | null;
  lastLogin: string | null;
  loginCount: number;
  orders: number;
  revenue: number;
  commission: number;
}

/** Calls an admin endpoint with the signed-in admin's Firebase token. */
export async function adminFetch<T>(action: string, params: Record<string, string | number> = {}): Promise<T> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in as an admin to see this data.");
  const token = await user.getIdToken();
  const qs = new URLSearchParams({ action, ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(`${API_BASE_URL}/api/admin?${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  return body as T;
}

/**
 * Loads admin data and keeps it live: refreshes every `intervalMs` while the tab is
 * visible, and immediately when the admin comes back to the tab. Old data stays on
 * screen while a refresh runs or if one fails.
 */
export function useLiveAdminData<T>(
  action: string,
  params: Record<string, string | number> = {},
  intervalMs = 15_000
): { data: T | null; error: string | null; loading: boolean; updatedAt: Date | null; refresh: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const paramKey = JSON.stringify(params);
  const seq = useRef(0);

  const refresh = useCallback(() => {
    const mine = ++seq.current;
    setLoading(true);
    adminFetch<T>(action, JSON.parse(paramKey))
      .then((d) => {
        if (mine !== seq.current) return;
        setData(d);
        setError(null);
        setUpdatedAt(new Date());
      })
      .catch((e: Error) => {
        if (mine === seq.current) setError(e.message);
      })
      .finally(() => {
        if (mine === seq.current) setLoading(false);
      });
  }, [action, paramKey]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, intervalMs);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, intervalMs]);

  return { data, error, loading, updatedAt, refresh };
}

export const formatINR = (n: number | null | undefined) =>
  `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
