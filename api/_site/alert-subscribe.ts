import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash } from "node:crypto";
import { applyRateLimit, getClientIp } from "../_ratelimit.js";
import { sbFetch } from "../_supabase.js";

/**
 * POST /api/alert-subscribe  { email, category, website? }
 * Saves a price-drop alert email to public.alert_notification_emails
 * (see supabase/alert_notification_emails.sql). Uses the service role key, so the
 * table stays unreadable to the public.
 */

const ALLOWED_ORIGINS = new Set(["https://yearnit.in", "https://www.yearnit.in"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Must match WATCH_TOPICS in src/components/DealsNewsletter.tsx.
export const ALERT_CATEGORIES = [
  "Earbuds & Headphones",
  "Smartphones Under ₹20,000",
  "Student Laptops",
  "Smartwatches & Fitness",
  "All Major Price Drops",
] as const;

interface Body { email?: unknown; category?: unknown; website?: unknown }

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const reqOrigin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(reqOrigin);
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGINS.has(reqOrigin) || isLocal ? reqOrigin : "https://yearnit.in");
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "POST") { res.status(405).json({ error: "Use POST." }); return; }

  // Per-IP: 5 signups/min, fail closed in production.
  if (!(await applyRateLimit(req, res, { limit: 5, windowMs: 60_000, keyPrefix: "alert-sub", failClosed: true }))) return;

  const body: Body = typeof req.body === "object" && req.body ? req.body : {};

  // Honeypot: bots fill the hidden "website" field. Pretend success, store nothing.
  if (typeof body.website === "string" && body.website.length > 0) { res.status(200).json({ success: true }); return; }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  const category = typeof body.category === "string" ? body.category : "";
  if (!(ALERT_CATEGORIES as readonly string[]).includes(category)) {
    res.status(400).json({ error: "Please choose a category." });
    return;
  }

  const ipHash = createHash("sha256").update(getClientIp(req) + (process.env.IP_HASH_SALT ?? "")).digest("hex");

  try {
    // Upsert on (email, category): a repeat signup re-activates an unsubscribed row
    // and keeps its original created_at and unsubscribe_token.
    const r = await sbFetch("alert_notification_emails?on_conflict=email,category", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        email,
        category,
        status: "active",
        unsubscribed_at: null,
        source: "homepage",
        ip_hash: ipHash,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) {
      console.error("[alert-subscribe] insert failed", r.status, (await r.text().catch(() => "")).slice(0, 200));
      res.status(500).json({ error: "Could not save your alert. Try again." });
      return;
    }
    // Same response for new and repeat signups: no email enumeration.
    res.status(200).json({ success: true });
  } catch (err) {
    console.error("[alert-subscribe] error", err instanceof Error ? err.message : err);
    res.status(500).json({ error: "Could not save your alert. Try again." });
  }
}
