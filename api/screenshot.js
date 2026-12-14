/**
 * Vercel Serverless Function: /api/screenshot
 * Resolves Cloudflare R2 object keys to temporary signed URLs, or streams them directly.
 * The bucket stays private:
 *  - Product-image/ and avatars/ are public site images (streamed with long caching).
 *  - Screenshot/ (support and order-proof screenshots) is readable by admins only.
 */

import { Readable } from "node:stream";
import { applyRateLimit } from "./_ratelimit.js";
import { verifyFirebaseToken, isAdminEmail } from "./_userAuth.js";
import { R2_BUCKET_NAME, getR2PresignedGetUrl, signR2Request } from "./_r2.js";

const PUBLIC_PREFIXES = ["Product-image/", "product-image/", "avatars/"];
const PRIVATE_PREFIXES = ["Screenshot/", "screenshots/"];
const MIN_EXPIRY = 60;
const MAX_EXPIRY = 604800; // 7 days, the S3/R2 presign maximum

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function clampExpiry(raw) {
  const n = Number.parseInt(String(raw ?? ""), 10);
  if (!Number.isFinite(n)) return 3600;
  return Math.min(MAX_EXPIRY, Math.max(MIN_EXPIRY, n));
}

export default async function handler(req, res) {
  setCors(res);

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  if (!["GET", "HEAD", "POST"].includes(req.method)) {
    res.setHeader("Allow", "GET, HEAD, POST, OPTIONS");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const allowed = await applyRateLimit(req, res, { limit: 120, windowMs: 60 * 1000, keyPrefix: "screenshot" });
  if (!allowed) return;

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const key = req.query?.key || body.key;
  const expiresIn = clampExpiry(req.query?.expires ?? body.expires);
  const shouldStream = req.query?.stream === "true" || req.query?.serve === "true";

  if (!key || typeof key !== "string") {
    return res.status(400).json({ error: "Missing required 'key' parameter." });
  }

  // Reject traversal and anything outside the known folders.
  const cleanKey = key.replace(/^\/+/, "");
  if (cleanKey.includes("..")) {
    return res.status(403).json({ error: "Access denied: Unauthorized storage path." });
  }
  const isPublic = PUBLIC_PREFIXES.some((p) => cleanKey.startsWith(p));
  const isPrivate = PRIVATE_PREFIXES.some((p) => cleanKey.startsWith(p));
  if (!isPublic && !isPrivate) {
    return res.status(403).json({ error: "Access denied: Unauthorized storage path." });
  }

  if (isPrivate) {
    const caller = await verifyFirebaseToken(req.headers?.authorization);
    if (!caller?.email || !caller.emailVerified || !(await isAdminEmail(caller.email))) {
      return res.status(403).json({ error: "Administrator sign-in required." });
    }
  }

  try {
    if (shouldStream) {
      const signed = signR2Request({ method: "GET", key: cleanKey, bucket: R2_BUCKET_NAME });
      const r2Res = await fetch(signed.url, { headers: signed.headers, signal: AbortSignal.timeout(8000) });
      if (!r2Res.ok || !r2Res.body) {
        const status = r2Res.status === 404 ? 404 : 502;
        return res.status(status).json({ error: status === 404 ? "Not found." : "Storage unavailable." });
      }

      res.setHeader("Content-Type", r2Res.headers.get("content-type") || "image/png");
      const len = r2Res.headers.get("content-length");
      if (len) res.setHeader("Content-Length", len);
      res.setHeader(
        "Cache-Control",
        isPublic ? "public, max-age=31536000, immutable" : "private, no-store"
      );
      res.statusCode = 200;
      if (req.method === "HEAD") return res.end();

      // Stream instead of buffering the whole object in memory.
      Readable.fromWeb(r2Res.body).pipe(res);
      return;
    }

    const signedUrl = getR2PresignedGetUrl(cleanKey, R2_BUCKET_NAME, expiresIn);
    return res.status(200).json({
      success: true,
      key: cleanKey,
      bucket: R2_BUCKET_NAME,
      signed_url: signedUrl,
      expires_in_seconds: expiresIn,
    });
  } catch (err) {
    console.error("Screenshot endpoint error:", err);
    return res.status(502).json({ error: "Failed to process storage request." });
  }
}
