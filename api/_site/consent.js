/**
 * /api/consent   (Authorization: Bearer <Firebase ID token>)
 *
 * GET  -> { consent: { ageConfirmed, marketing, noticeVersion, createdAt } | null }
 *         The signed-in user's current DPDP consent (newest row in public.consent_records).
 * POST { ageConfirmed: true, marketing: boolean, noticeVersion: "YYYY-MM-DD", source: "signup"|"prompt" }
 * POST { marketing: boolean, source: "settings" }   change marketing only; keeps the rest
 *      -> 201 { consent }
 *
 * Rows are only ever added (supabase/consents.sql), so the history is the proof of consent.
 * The user comes from the verified token, never from the body.
 */
import { createHash } from "node:crypto";
import { verifyFirebaseToken, setUserCors } from "../_userAuth.js";
import { applyRateLimit, getClientIp } from "../_ratelimit.js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY; // server-only, never VITE_
const VERSION_RE = /^\d{4}-\d{2}-\d{2}$/;
const SOURCES = new Set(["signup", "prompt", "settings"]);

function sb(path, init = {}) {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(5000),
  });
}

const toClient = (row) =>
  row
    ? {
        ageConfirmed: row.age_confirmed === true,
        marketing: row.marketing === true,
        noticeVersion: row.notice_version,
        createdAt: row.created_at,
      }
    : null;

async function latest(uid) {
  const r = await sb(
    `consent_records?select=age_confirmed,marketing,notice_version,created_at&uid=eq.${encodeURIComponent(uid)}&order=created_at.desc&limit=1`
  );
  if (!r.ok) throw new Error(`read ${r.status}`);
  const rows = await r.json();
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try {
    return JSON.parse(String(req.body || "{}"));
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  setUserCors(res, req, "GET, POST, OPTIONS");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Use GET or POST." });

  if (!(await applyRateLimit(req, res, { limit: 30, windowMs: 60_000, keyPrefix: "consent" }))) return;

  const user = await verifyFirebaseToken(req.headers.authorization);
  if (!user) return res.status(401).json({ error: "Sign in required." });

  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error("consent: SUPABASE_SERVICE_ROLE_KEY / SUPABASE_URL not configured");
    return res.status(503).json({ error: "Not configured." });
  }

  try {
    if (req.method === "GET") {
      return res.status(200).json({ consent: toClient(await latest(user.uid)) });
    }

    const body = parseBody(req);
    const source = SOURCES.has(body.source) ? body.source : "signup";
    if (typeof body.marketing !== "boolean") return res.status(400).json({ error: "marketing must be true or false." });

    let ageConfirmed;
    let noticeVersion;
    if (source === "settings") {
      // Changing the marketing choice later keeps the age confirmation and notice version on record.
      const prev = await latest(user.uid);
      if (!prev || prev.age_confirmed !== true) return res.status(409).json({ error: "Confirm your age first." });
      ageConfirmed = true;
      noticeVersion = prev.notice_version;
    } else {
      if (body.ageConfirmed !== true) {
        return res.status(400).json({ error: "You must be 18 or older to create an account." });
      }
      if (typeof body.noticeVersion !== "string" || !VERSION_RE.test(body.noticeVersion)) {
        return res.status(400).json({ error: "Missing privacy notice version." });
      }
      ageConfirmed = true;
      noticeVersion = body.noticeVersion;
    }

    const row = {
      uid: user.uid,
      email: user.email || null,
      age_confirmed: ageConfirmed,
      marketing: body.marketing,
      notice_version: noticeVersion,
      source,
      ip_hash: createHash("sha256").update(getClientIp(req) + (process.env.IP_HASH_SALT ?? "")).digest("hex"),
      user_agent: String(req.headers["user-agent"] || "").slice(0, 300),
    };
    const r = await sb("consent_records", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(row),
    });
    if (!r.ok) {
      console.error("consent: insert failed", r.status, (await r.text().catch(() => "")).slice(0, 300));
      return res.status(r.status === 404 ? 503 : 500).json({ error: "Could not save your choice." });
    }
    const [saved] = await r.json();
    return res.status(201).json({ consent: toClient(saved) });
  } catch (err) {
    console.error("consent:", err instanceof Error ? err.message : err);
    return res.status(500).json({ error: "Could not save your choice." });
  }
}
