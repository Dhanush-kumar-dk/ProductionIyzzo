import type { VercelRequest, VercelResponse } from "@vercel/node";
import { SUPABASE_URL, SUPABASE_SERVICE_KEY, requireAdminRequest } from "../_adminAuth.js";

/**
 * GET /api/admin?action=stats&days=30   (admin only)
 * Every live dashboard number in one call: users and logins, visitors, orders, alert
 * signups and a per-day series. Computed in Postgres by public.admin_dashboard_stats
 * (supabase/admin_dashboard.sql).
 */
export default async function statsHandler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET." });
  if (!(await requireAdminRequest(req, res))) return;

  const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/admin_dashboard_stats`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_days: days }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const detail = (await r.text().catch(() => "")).slice(0, 300);
      console.error("admin stats failed:", r.status, detail);
      // 404 = the SQL in supabase/admin_dashboard.sql has not been run yet.
      return res.status(r.status === 404 ? 503 : 502).json({
        error: r.status === 404 ? "Dashboard database functions are missing. Run supabase/admin_dashboard.sql." : "Could not load stats.",
      });
    }
    return res.status(200).json(await r.json());
  } catch (err) {
    console.error("admin stats:", err instanceof Error ? err.message : err);
    return res.status(500).json({ error: "Could not load stats." });
  }
}
