import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash } from "node:crypto";
import { applyRateLimit, getClientIp } from "./_ratelimit.js";
import { sbFetch } from "./_supabase.js";

const ALLOWED_ORIGINS = new Set(["https://yearnit.in", "https://www.yearnit.in"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface LeadBody { email?: unknown; source?: unknown; website?: unknown }

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const reqOrigin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  const corsOrigin = ALLOWED_ORIGINS.has(reqOrigin) ? reqOrigin : "https://yearnit.in";
  res.setHeader("Access-Control-Allow-Origin", corsOrigin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "POST") { res.status(405).json({ error: "Use POST." }); return; }

  // Per-IP: 5 signups/min, fail closed in production
  if (!(await applyRateLimit(req, res, { limit: 5, windowMs: 60_000, keyPrefix: "leads", failClosed: true }))) return;

  const body: LeadBody = typeof req.body === "object" && req.body ? req.body : {};

  // Honeypot: bots fill the hidden "website" field. Pretend success.
  if (typeof body.website === "string" && body.website.length > 0) { res.status(200).json({ success: true }); return; }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  const source = (typeof body.source === "string" ? body.source : "web").replace(/[^a-z0-9_-]/gi, "").slice(0, 40) || "web";

  const ipHash = createHash("sha256").update(getClientIp(req) + (process.env.IP_HASH_SALT ?? "")).digest("hex");

  try {
    const r = await sbFetch("leads?on_conflict=email", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({ email, source, ip_hash: ipHash }),
    });
    if (!r.ok && r.status !== 409) {
      console.error("[leads] insert failed", r.status);
      res.status(500).json({ error: "Could not save your subscription. Try again." });
      return;
    }
    // Same response for new and duplicate: no email enumeration
    res.status(200).json({ success: true });
  } catch (err) {
    console.error("[leads] error", err instanceof Error ? err.message : err);
    res.status(500).json({ error: "Could not save your subscription. Try again." });
  }
}