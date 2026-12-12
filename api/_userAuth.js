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

/** Sends 401 and returns null when the caller is not signed in. */
export async function requireUser(req, res) {
  const user = await verifyFirebaseToken(req.headers?.authorization);
  if (!user || !user.email) {
    res.status(401).json({ error: "Sign in required." });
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
