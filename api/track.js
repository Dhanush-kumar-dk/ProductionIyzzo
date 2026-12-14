/**
 * Vercel Serverless Function: /api/track
 * Handles Meta Conversions API (CAPI) server-side event dispatch with
 * SHA-256 PII hashing, event_id deduplication, and strict Business Tool Terms filtering.
 */

import crypto from "crypto";
import { applyRateLimit, getClientIp } from "./_ratelimit.js";

const SENSITIVE_PATH_PREFIXES = ["/admin", "/profile", "/account"];
const BLOCKED_CUSTOM_KEYS = new Set([
  "email",
  "phone",
  "name",
  "password",
  "upi",
  "upi_id",
  "account_number",
  "ifsc",
  "ifsc_code",
  "bank",
  "token",
  "secret",
  "screenshot_key",
]);

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function sha256Normalized(value) {
  if (!value || typeof value !== "string") return undefined;
  const cleaned = value.trim().toLowerCase();
  if (!cleaned) return undefined;
  return crypto.createHash("sha256").update(cleaned).digest("hex");
}

function sha256Phone(phone) {
  if (!phone || typeof phone !== "string") return undefined;
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.length < 7) return undefined;
  return crypto.createHash("sha256").update(digits).digest("hex");
}

function sanitizeCustomData(customData) {
  const clean = {};
  if (!customData || typeof customData !== "object") return clean;
  for (const [k, v] of Object.entries(customData)) {
    if (v === undefined || v === null || v === "") continue;
    if (BLOCKED_CUSTOM_KEYS.has(k.toLowerCase())) continue;
    clean[k] = v;
  }
  return clean;
}

export default async function handler(req, res) {
  setCors(res);

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  // Public relay to Meta: throttle it so nobody can flood or pollute the pixel's data.
  const allowed = await applyRateLimit(req, res, { limit: 60, windowMs: 60 * 1000, keyPrefix: "track" });
  if (!allowed) return;

  try {
    const {
      eventName = "PageView",
      eventId,
      eventSourceUrl,
      userData = {},
      customData = {},
      attribution = {},
    } = req.body && typeof req.body === "object" ? req.body : {};

    // Standard/custom Meta event names only: letters, digits, underscore.
    if (typeof eventName !== "string" || !/^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(eventName)) {
      return res.status(400).json({ error: "Invalid eventName." });
    }

    // Never forward events from sensitive admin/profile/billing paths
    const sourceUrl = String(eventSourceUrl || req.headers.referer || "https://yearnit.in");
    try {
      const parsed = new URL(sourceUrl);
      const pathLower = parsed.pathname.toLowerCase();
      if (SENSITIVE_PATH_PREFIXES.some((prefix) => pathLower.startsWith(prefix))) {
        return res.status(200).json({
          success: true,
          skipped: true,
          reason: "sensitive_route_excluded",
        });
      }
    } catch {
      // Fallback to default URL
    }

    const metaPixelId =
      process.env.META_PIXEL_ID ||
      process.env.VITE_META_PIXEL_ID ||
      "1459486569390454";

    const metaAccessToken =
      process.env.META_ACCESS_TOKEN ||
      process.env.FB_ACCESS_TOKEN ||
      "";

    // Graph API versions expire ~2 years after release; keep this current (env override).
    const graphVersion = process.env.META_GRAPH_VERSION || "v23.0";
    // Set META_TEST_EVENT_CODE (from Events Manager > Test events) to see server events live there.
    const testEventCode = process.env.META_TEST_EVENT_CODE || "";
    // Reported back so you can tell from the browser whether CAPI is really working.
    let capi = "not_configured";

    // Forward to Meta Graph Conversions API only when access token is configured
    if (metaPixelId && metaAccessToken) {
      try {
        const hashedEmail = sha256Normalized(userData.email);
        const hashedPhone = sha256Phone(userData.phone);

        const clientIp = getClientIp(req);

        const metaUserData = {
          client_ip_address: clientIp || undefined,
          client_user_agent: req.headers["user-agent"] || undefined,
          fbp: userData.fbp || attribution.fbp || undefined,
          fbc: userData.fbc || attribution.fbc || undefined,
          ...(hashedEmail ? { em: [hashedEmail] } : {}),
          ...(hashedPhone ? { ph: [hashedPhone] } : {}),
        };

        const payload = {
          data: [
            {
              event_name: eventName,
              event_time: Math.floor(Date.now() / 1000),
              event_id: eventId,
              event_source_url: sourceUrl,
              action_source: "website",
              user_data: metaUserData,
              custom_data: sanitizeCustomData(customData),
            },
          ],
        };

        // Token goes in the body (not the URL, which ends up in logs); bounded wait.
        const metaRes = await fetch(`https://graph.facebook.com/${graphVersion}/${metaPixelId}/events`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            ...(testEventCode ? { test_event_code: testEventCode } : {}),
            access_token: metaAccessToken,
          }),
          signal: AbortSignal.timeout(3000),
        });
        if (metaRes.ok) {
          capi = "sent";
        } else {
          capi = "rejected";
          // Meta's error explains bad token / pixel id / payload; log it server-side only.
          const detail = await metaRes.text().catch(() => "");
          console.warn("Meta CAPI rejected event:", metaRes.status, detail.slice(0, 300));
        }
      } catch (metaErr) {
        capi = "failed";
        console.warn("Meta CAPI dispatch warning:", metaErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      received: true,
      capi,
      event: eventName,
      eventId: eventId || null,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error("Tracking endpoint error:", error);
    return res.status(200).json({ success: false, error: "Failed to process tracking event" });
  }
}
