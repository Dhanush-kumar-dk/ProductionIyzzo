/**
 * POST /api/tracking-id   (Authorization: Bearer <Firebase ID token>)
 *
 * Returns the signed-in user's own Amazon Associates tracking ID, assigning the next
 * free one from public.tracking_ids on first call (see supabase/tracking_ids.sql).
 * The user is identified only by the verified token, never by anything in the body.
 *
 * Responses: 200 { trackingId } | 200 { trackingId: null, reason: "pool_empty" }
 *            401 not signed in | 429 rate limited | 500/503 server problem
 */
import { verifyFirebaseToken, setUserCors } from "../_userAuth.js";
import { applyRateLimit } from "../_ratelimit.js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY; // server-only, never VITE_
const TAG_RE = /^[a-z0-9][a-z0-9_-]{1,60}-\d{2}$/i;

export default async function handler(req, res) {
  setUserCors(res, req, "POST, OPTIONS");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });

  if (!(await applyRateLimit(req, res, { limit: 20, windowMs: 60_000, keyPrefix: "tracking-id" }))) return;

  const user = await verifyFirebaseToken(req.headers.authorization);
  if (!user) return res.status(401).json({ error: "Sign in required." });

  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error("tracking-id: SUPABASE_SERVICE_ROLE_KEY / SUPABASE_URL not configured");
    return res.status(503).json({ error: "Not configured." });
  }

  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/assign_tracking_id`, {
      method: "POST",
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_uid: user.uid, p_email: user.email }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) {
      console.error("tracking-id: assign failed", r.status, (await r.text().catch(() => "")).slice(0, 300));
      return res.status(500).json({ error: "Could not assign a tracking ID." });
    }
    const tag = await r.json();
    if (typeof tag === "string" && TAG_RE.test(tag)) return res.status(200).json({ trackingId: tag });

    // Every ID in the pool is taken: the browser keeps using the site default tag.
    console.warn("tracking-id: pool empty, user", user.uid, "gets the default tag");
    return res.status(200).json({ trackingId: null, reason: "pool_empty" });
  } catch (err) {
    console.error("tracking-id:", err instanceof Error ? err.message : err);
    return res.status(500).json({ error: "Could not assign a tracking ID." });
  }
}
