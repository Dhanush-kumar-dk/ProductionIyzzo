import type { VercelRequest, VercelResponse } from "@vercel/node";
import { SUPABASE_URL, SUPABASE_SERVICE_KEY, requireAdminRequest } from "../_adminAuth.js";

interface TrackingRow {
  unique_no: string;
  tracking_id: string;
  assigned_email: string | null;
  assigned_at: string | null;
  last_login_at?: string | null;
  login_count?: number | null;
}

interface OrderRow {
  trackingID?: string | null;
  revenue?: string | number | null;
  advertisingFee?: string | number | null;
}

const money = (v: unknown) => {
  const n = Number(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/**
 * GET /api/admin?action=users   (admin only)
 * Every user who has signed in, newest activity first: their unique number (YN-001 ...),
 * tracking ID, email, first and last sign-in, sign-in count, and the orders and
 * commission credited to their tracking ID. Source: public.tracking_ids + public.orders.
 */
export default async function usersHandler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET." });
  if (!(await requireAdminRequest(req, res))) return;

  const headers = { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` };
  const get = (path: string) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers, signal: AbortSignal.timeout(8000) });

  try {
    // Ask for the login columns; fall back if supabase/admin_dashboard.sql hasn't been run yet.
    let usersRes = await get(
      "tracking_ids?select=unique_no,tracking_id,assigned_email,assigned_at,last_login_at,login_count&assigned_uid=not.is.null&order=last_login_at.desc.nullslast&limit=5000"
    );
    if (usersRes.status === 400) {
      usersRes = await get(
        "tracking_ids?select=unique_no,tracking_id,assigned_email,assigned_at&assigned_uid=not.is.null&order=assigned_at.desc&limit=5000"
      );
    }
    if (!usersRes.ok) {
      console.error("admin users failed:", usersRes.status, (await usersRes.text().catch(() => "")).slice(0, 300));
      return res.status(usersRes.status === 404 ? 503 : 502).json({
        error: usersRes.status === 404 ? "Tracking ID table is missing. Run supabase/tracking_ids.sql." : "Could not load users.",
      });
    }
    const rows = (await usersRes.json()) as TrackingRow[];

    // Orders and commission per tracking ID (missing orders table just means zeros).
    const perTag = new Map<string, { orders: number; revenue: number; fees: number }>();
    const ordersRes = await get("orders?select=trackingID,revenue,advertisingFee&limit=50000").catch(() => null);
    if (ordersRes?.ok) {
      for (const o of (await ordersRes.json()) as OrderRow[]) {
        const tag = (o.trackingID || "").trim().toLowerCase();
        if (!tag) continue;
        const agg = perTag.get(tag) ?? { orders: 0, revenue: 0, fees: 0 };
        agg.orders += 1;
        agg.revenue += money(o.revenue);
        agg.fees += money(o.advertisingFee);
        perTag.set(tag, agg);
      }
    }

    const users = rows.map((r) => {
      const agg = perTag.get(r.tracking_id.toLowerCase()) ?? { orders: 0, revenue: 0, fees: 0 };
      return {
        uniqueNo: r.unique_no,
        trackingId: r.tracking_id,
        email: r.assigned_email,
        firstLogin: r.assigned_at,
        lastLogin: r.last_login_at ?? r.assigned_at,
        loginCount: r.login_count ?? 1,
        orders: agg.orders,
        revenue: Math.round(agg.revenue * 100) / 100,
        commission: Math.round(agg.fees * 100) / 100,
      };
    });

    return res.status(200).json({ users, generatedAt: new Date().toISOString() });
  } catch (err) {
    console.error("admin users:", err instanceof Error ? err.message : err);
    return res.status(500).json({ error: "Could not load users." });
  }
}
