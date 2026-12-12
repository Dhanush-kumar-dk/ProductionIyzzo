/**
 * Vercel Serverless Function: /api/profile
 * Manages user profile metadata stored in the dedicated Supabase 'user_profiles' table.
 * Supported Methods: GET (lookup / username uniqueness check), PATCH (update profile)
 */

import { applyRateLimit } from "./_ratelimit.js";
import { requireUser, setUserCors, verifyFirebaseToken } from "./_userAuth.js";

const SUPABASE_URL =
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  "https://zxwfwtagcqwwevnuqber.supabase.co";

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_SECRET_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_KEY ||
  "sb_publishable_Cee7KZOIemSQnwoJh6tW4A_jVB7X0PE";

const PRIMARY_TABLE = "user_profiles";
const FALLBACK_TABLE = "profiles";


async function fetchFromSupabase(path, options = {}) {
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Try user_profiles first, fallback to profiles if 404
  let targetUrl = `${SUPABASE_URL}/rest/v1/${PRIMARY_TABLE}${path}`;
  let response = await fetch(targetUrl, { ...options, headers });

  if (response.status === 404) {
    targetUrl = `${SUPABASE_URL}/rest/v1/${FALLBACK_TABLE}${path}`;
    response = await fetch(targetUrl, { ...options, headers });
  }

  return response;
}

export default async function handler(req, res) {
  setUserCors(res, req, "GET, PATCH, OPTIONS");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Rate limit profile endpoints: 30 requests per minute per IP
  const allowed = await applyRateLimit(req, res, {
    limit: 30,
    windowMs: 60 * 1000,
    keyPrefix: "profile",
  });
  if (!allowed) return;

  // -------------------------------------------------------------
  // GET: Fetch profile OR Check username availability
  // -------------------------------------------------------------
  if (req.method === "GET") {
    const { check_username } = req.query;

    // Check unique username availability
    if (check_username) {
      const cleanUser = String(check_username).trim().toLowerCase();
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUser)) {
        return res.status(200).json({
          available: false,
          error: "Username must be 3-30 characters and contain only letters, numbers, or underscores.",
        });
      }

      try {
        const queryPath = `?select=id,username&username=ilike.${encodeURIComponent(cleanUser)}&limit=1`;
        const r = await fetchFromSupabase(queryPath);
        if (!r.ok) {
          return res.status(200).json({ available: true });
        }
        const data = await r.json();
        const existing = Array.isArray(data) && data.length > 0 ? data[0] : null;

        // Signed-in callers may keep their own username; anonymous checks just see "taken".
        const caller = await verifyFirebaseToken(req.headers.authorization);
        if (existing && existing.email !== caller?.email) {
          return res.status(200).json({ available: false, error: "Username is already taken." });
        }
        return res.status(200).json({ available: true });
      } catch (err) {
        return res.status(200).json({ available: true });
      }
    }

    // A profile is only ever returned to its owner, identified by the verified token.
    const user = await requireUser(req, res);
    if (!user) return;
    const filter = `email=eq.${encodeURIComponent(user.email)}`;

    try {
      const r = await fetchFromSupabase(`?select=*&${filter}&limit=1`);
      if (!r.ok) {
        return res.status(200).json({ profile: null });
      }
      const rows = await r.json();
      return res.status(200).json({ profile: Array.isArray(rows) && rows.length > 0 ? rows[0] : null });
    } catch (err) {
      console.warn("Profile fetch error:", err);
      return res.status(500).json({ error: "Failed to query user_profiles database table." });
    }
  }

  // -------------------------------------------------------------
  // PATCH: Update Profile Fields in user_profiles
  // -------------------------------------------------------------
  if (req.method === "PATCH") {
    const user = await requireUser(req, res);
    if (!user) return;
    const {
      username,
      full_name,
      headline,
      avatar_url,
      company,
      job_title,
      location,
      website,
      social_links,
      preferences,
      notifications,
      billing,
      two_factor_enabled,
    } = req.body || {};

    // Validation
    if (headline && String(headline).length > 160) {
      return res.status(400).json({ error: "Headline cannot exceed 160 characters." });
    }

    if (username) {
      const cleanUser = String(username).trim().toLowerCase();
      if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUser)) {
        return res.status(400).json({
          error: "Username must be between 3 and 30 alphanumeric characters or underscores.",
        });
      }
    }

    const payload = {
      updated_at: new Date().toISOString(),
    };

    if (username !== undefined) payload.username = String(username).trim().toLowerCase();
    if (full_name !== undefined) payload.full_name = String(full_name).trim();
    if (headline !== undefined) payload.headline = String(headline).trim().slice(0, 160);
    if (avatar_url !== undefined) payload.avatar_url = String(avatar_url).trim();
    if (company !== undefined) payload.company = String(company).trim();
    if (job_title !== undefined) payload.job_title = String(job_title).trim();
    if (location !== undefined) payload.location = String(location).trim();
    if (website !== undefined) payload.website = String(website).trim();
    if (social_links !== undefined) payload.social_links = social_links;
    if (preferences !== undefined) payload.preferences = preferences;
    if (notifications !== undefined) payload.notifications = notifications;
    // Only the payout destination is user-editable; balances are set by the server, never the client.
    if (billing && typeof billing === "object") {
      const upi = billing.upi_id === undefined ? undefined : String(billing.upi_id).trim().slice(0, 100);
      if (upi !== undefined && upi !== "" && !/^[\w.\-]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,64}$/.test(upi)) {
        return res.status(400).json({ error: "Enter a valid UPI ID, like name@bank." });
      }
      if (upi !== undefined) {
        // Merge into the stored billing JSON so wallet/pending amounts stay whatever the server last set.
        let current = {};
        try {
          const r = await fetchFromSupabase(`?select=billing&email=eq.${encodeURIComponent(user.email)}&limit=1`);
          const rows = r.ok ? await r.json() : [];
          current = (Array.isArray(rows) && rows[0]?.billing) || {};
        } catch {
          return res.status(503).json({ error: "Could not load billing details. Try again." });
        }
        payload.billing = { wallet_balance: 0, pending_cashback: 0, payout_method: "UPI", ...current, upi_id: upi };
      }
    }
    if (two_factor_enabled !== undefined) payload.two_factor_enabled = Boolean(two_factor_enabled);
    payload.email = user.email;
    payload.id = user.uid;

    try {
      // Upsert profile record into Supabase user_profiles table
      const upsertPath = `?on_conflict=email`;
      const r = await fetchFromSupabase(upsertPath, {
        method: "POST",
        headers: {
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify(payload),
      });

      if (!r.ok) {
        const errText = await r.text();
        return res.status(r.status).json({ error: `Database error: ${errText}` });
      }

      const updated = await r.json();
      return res.status(200).json({
        success: true,
        table: PRIMARY_TABLE,
        profile: Array.isArray(updated) && updated.length > 0 ? updated[0] : payload,
      });
    } catch (err) {
      console.warn("Profile update error:", err);
      return res.status(500).json({ error: "Failed to persist profile updates to user_profiles table." });
    }
  }

  return res.status(405).json({ error: "Method not allowed. Supported: GET, PATCH." });
}
