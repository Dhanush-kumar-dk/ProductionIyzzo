/**
 * POST /api/visit  { v: "<random visitor id>" }
 * Counts one page view for the admin dashboard's live visitor numbers
 * (public.site_visits via public.record_visit, supabase/admin_dashboard.sql).
 * Stores no IP, no URL, nothing personal: only a random id the browser made up.
 * Always answers 204 so a tracking hiccup never shows up as a page error.
 */
import { applyRateLimit } from "../_ratelimit.js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const VISITOR_RE = /^[A-Za-z0-9_-]{8,64}$/;
const BOT_RE = /bot|crawl|spider|slurp|preview|lighthouse|headless|pingdom|uptime/i;

export default async function visitHandler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });

  if (!(await applyRateLimit(req, res, { limit: 120, windowMs: 60_000, keyPrefix: "visit" }))) return;

  // sendBeacon posts text/plain, so the body may arrive as a string.
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const visitor = body && typeof body.v === "string" ? body.v : "";
  const ua = String(req.headers["user-agent"] || "");
  if (!VISITOR_RE.test(visitor) || BOT_RE.test(ua) || !SUPABASE_URL || !SERVICE_KEY) {
    return res.status(204).end();
  }

  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/record_visit`, {
      method: "POST",
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_visitor: visitor }),
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) console.warn("visit: record failed", r.status);
  } catch (err) {
    console.warn("visit:", err instanceof Error ? err.message : err);
  }
  return res.status(204).end();
}
