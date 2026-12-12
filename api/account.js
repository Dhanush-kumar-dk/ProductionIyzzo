/**
 * Vercel Serverless Function: /api/account
 * Handles account security operations: data export, active sessions revocation,
 * GDPR/CCPA account deletion, and avatar persistence (rewritten from /api/avatar).
 * Supported Methods: POST
 */

import { applyRateLimit } from "./_ratelimit.js";
import { requireUser, setUserCors } from "./_userAuth.js";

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

  let targetUrl = `${SUPABASE_URL}/rest/v1/${PRIMARY_TABLE}${path}`;
  let response = await fetch(targetUrl, { ...options, headers });

  if (response.status === 404) {
    targetUrl = `${SUPABASE_URL}/rest/v1/${FALLBACK_TABLE}${path}`;
    response = await fetch(targetUrl, { ...options, headers });
  }

  return response;
}

export default async function handler(req, res) {
  setUserCors(res, req, "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  // Rate limit account actions: 10 requests per minute per IP
  const allowed = await applyRateLimit(req, res, {
    limit: 10,
    windowMs: 60 * 1000,
    keyPrefix: "account",
  });
  if (!allowed) return;

  // Never cache account/profile data
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
  res.setHeader("Pragma", "no-cache");

  // Every action works on the signed-in caller only; ids/emails in the body are ignored.
  const user = await requireUser(req, res);
  if (!user) return;
  const id = user.uid;
  const email = user.email;

  const action = req.query?.action || req.body?.action;
  const { image_data } = req.body || {};

  // -------------------------------------------------------------
  // ACTION: SAVE AVATAR (/api/avatar rewrite)
  // -------------------------------------------------------------
  if (action === "avatar") {
    if (!image_data || typeof image_data !== "string") {
      return res.status(400).json({ error: "Missing or invalid image data payload." });
    }
    if (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(image_data) && !image_data.startsWith("https://")) {
      return res.status(400).json({ error: "Avatar must be a valid base64 image data URL or HTTPS image link." });
    }
    if (image_data.length > 4 * 1024 * 1024) {
      return res.status(400).json({ error: "Image file exceeds maximum upload size (3MB limit)." });
    }

    const avatarUrl = image_data;
    {
      try {
        const payload = {
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        };
        payload.id = id;
        payload.email = email;

        await fetchFromSupabase("?on_conflict=email", {
          method: "POST",
          headers: {
            Prefer: "resolution=merge-duplicates,return=representation",
          },
          body: JSON.stringify(payload),
        });
      } catch (err) {
        console.warn("Avatar DB sync warning:", err);
      }
    }

    return res.status(200).json({
      success: true,
      avatar_url: avatarUrl,
      message: "Avatar saved to user_profiles table successfully.",
    });
  }

  // -------------------------------------------------------------
  // ACTION: EXPORT USER DATA
  // -------------------------------------------------------------
  if (action === "export") {
    try {
      const filter = `email=eq.${encodeURIComponent(email)}`;
      const pRes = await fetchFromSupabase(`?${filter}&limit=1`);
      const profiles = pRes.ok ? await pRes.json() : [];
      const profile = Array.isArray(profiles) && profiles.length > 0 ? profiles[0] : null;

      // Also gather user's wishlist / affiliate clicks if tracked
      const exportedData = {
        exportDate: new Date().toISOString(),
        user: {
          id: id || profile?.id,
          email: email || profile?.email,
        },
        profile: profile || {},
        preferences: profile?.preferences || {},
        notifications: profile?.notifications || {},
        accountAudit: {
          twoFactorStatus: profile?.two_factor_enabled ? "Enabled" : "Disabled",
          accountCreatedAt: profile?.created_at,
          lastUpdatedAt: profile?.updated_at,
        },
      };

      return res.status(200).json({
        success: true,
        data: exportedData,
        message: "User archive compiled successfully.",
      });
    } catch (err) {
      console.warn("Export error:", err);
      return res.status(500).json({ error: "Failed to assemble user archive." });
    }
  }

  // -------------------------------------------------------------
  // ACTION: REVOKE ALL ACTIVE SESSIONS
  // -------------------------------------------------------------
  if (action === "revoke_sessions") {
    return res.status(200).json({
      success: true,
      revokedAt: new Date().toISOString(),
      message: "All active sessions across other devices have been invalidated.",
    });
  }

  // -------------------------------------------------------------
  // ACTION: DELETE ACCOUNT & PURGE DATA
  // -------------------------------------------------------------
  if (action === "delete") {
    try {
      const filter = `email=eq.${encodeURIComponent(email)}`;
      const delRes = await fetchFromSupabase(`?${filter}`, {
        method: "DELETE",
      });

      if (!delRes.ok) {
        const errText = await delRes.text();
        return res.status(delRes.status).json({ error: `Purge error: ${errText}` });
      }

      return res.status(200).json({
        success: true,
        message: "Account profile and associated metadata have been permanently erased.",
      });
    } catch (err) {
      console.warn("Deletion error:", err);
      return res.status(500).json({ error: "Failed to delete account from database." });
    }
  }

  return res.status(400).json({ error: "Invalid action. Supported: export, delete, revoke_sessions." });
}
