// Verifies a Firebase ID token (signature, issuer, audience, expiry) against Google's public keys.
// Use the returned uid/email as the caller's identity; never trust ids or emails sent in the request.
import { createRemoteJWKSet, jwtVerify } from "jose";

const PROJECT = process.env.FIREBASE_PROJECT_ID || "drop-e7d21";
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

/**
 * @param {string | undefined} authHeader  The request's Authorization header.
 * @returns {Promise<{ uid: string, email: string | null, emailVerified: boolean } | null>}
 */
export async function verifyFirebaseToken(authHeader) {
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT}`,
      audience: PROJECT,
    });
    if (!payload.sub) return null;
    return {
      uid: String(payload.sub),
      email: typeof payload.email === "string" ? payload.email.trim().toLowerCase() : null,
      emailVerified: payload.email_verified === true,
    };
  } catch {
    return null;
  }
}

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://zxwfwtagcqwwevnuqber.supabase.co";

/**
 * True when `email` is in `public.admins` (via the `is_admin_email` RPC).
 * Fails closed: a timeout or any error means "not an admin". The RPC's answer comes from the
 * admins table, so calling it with the publishable key (when no service key is set) is safe.
 */
export async function isAdminEmail(email) {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_SECRET_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    "sb_publishable_Cee7KZOIemSQnwoJh6tW4A_jVB7X0PE";
  if (!email) return false;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin_email`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ check_email: String(email).trim().toLowerCase() }),
      signal: AbortSignal.timeout(5000),
    });
    return r.ok && (await r.json()) === true;
  } catch {
    return false;
  }
}

/**
 * Sends 401/403 and returns null unless the caller is signed in with a verified email.
 * Profile and account rows are keyed by email, so an unverified email (anyone can sign up
 * with someone else's address) must never be accepted as proof of identity.
 */
export async function requireUser(req, res) {
  const user = await verifyFirebaseToken(req.headers?.authorization);
  if (!user || !user.email) {
    res.status(401).json({ error: "Sign in required." });
    return null;
  }
  if (!user.emailVerified) {
    res.status(403).json({ error: "Please verify your email address first.", code: "email_unverified" });
    return null;
  }
  return user;
}

const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || "https://yearnit.in,https://www.yearnit.in")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

/** CORS for endpoints that act on a signed-in user: only our own site may call them from a browser. */
export function setUserCors(res, req, methods) {
  const origin = req.headers?.origin;
  if (origin && (ALLOWED_ORIGINS.has(origin) || /^http:\/\/localhost:\d+$/.test(origin))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}
