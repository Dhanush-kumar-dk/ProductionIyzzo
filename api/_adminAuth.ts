import type { VercelRequest, VercelResponse } from "@vercel/node";
import { verifyFirebaseToken } from "./_userAuth.js";

export const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || "https://zxwfwtagcqwwevnuqber.supabase.co";

// Use Service Role Key on the server so RLS-protected tables remain accessible after admin check
export const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SECRET_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_Cee7KZOIemSQnwoJh6tW4A_jVB7X0PE";

export function setCors(res: VercelResponse, methods = "GET, POST, OPTIONS"): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey");
}

/**
 * Verifies a Firebase ID token's signature, issuer, audience and expiry against Google's
 * public keys and returns the caller's email. Admin access also requires a verified email.
 * There is deliberately no "decode without verifying" fallback: an unsigned token is rejected.
 */
export async function getEmailFromFirebaseToken(authHeader?: string): Promise<string | null> {
  const user = await verifyFirebaseToken(authHeader);
  if (!user?.email || !user.emailVerified) return null;
  return user.email;
}

/**
 * Checks if an email exists in `public.admins` using the `is_admin_email` RPC.
 */
export async function checkAdminInSupabase(email: string): Promise<boolean> {
  try {
    const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin_email`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ check_email: email.trim().toLowerCase() }),
    });

    if (!rpcRes.ok) return false;
    const result = await rpcRes.json();
    return result === true;
  } catch {
    return false;
  }
}

/**
 * Express/Vercel guard that rejects non-admin callers with 401/403.
 */
export async function requireAdminRequest(
  req: VercelRequest,
  res: VercelResponse
): Promise<string | null> {
  const email = await getEmailFromFirebaseToken(req.headers.authorization);
  if (!email) {
    res.status(401).json({ error: "Unauthorized: Missing or invalid authentication token." });
    return null;
  }

  const isAdmin = await checkAdminInSupabase(email);
  if (!isAdmin) {
    res.status(403).json({ error: "Forbidden: Administrator privileges required." });
    return null;
  }

  return email;
}