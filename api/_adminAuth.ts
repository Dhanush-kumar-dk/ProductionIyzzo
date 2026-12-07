import type { VercelRequest, VercelResponse } from "@vercel/node";

export const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || "https://zxwfwtagcqwwevnuqber.supabase.co";

// Use Service Role Key on the server so RLS-protected tables remain accessible after admin check
export const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SECRET_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_Cee7KZOIemSQnwoJh6tW4A_jVB7X0PE";

const FIREBASE_WEB_API_KEY = process.env.VITE_FIREBASE_API_KEY || "";

export function setCors(res: VercelResponse, methods = "GET, POST, OPTIONS"): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey");
}

/**
 * Verifies a Firebase ID token via Google Identity Toolkit and extracts the user's email.
 */
export async function getEmailFromFirebaseToken(authHeader?: string): Promise<string | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken === "admin") return null;

  // Verify signature & expiry via Firebase Auth REST API if API key is configured
  if (FIREBASE_WEB_API_KEY) {
    try {
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!verifyRes.ok) return null;
      const data = (await verifyRes.json()) as {
        users?: Array<{ email?: string; emailVerified?: boolean }>;
      };
      const email = data.users?.[0]?.email;
      return email ? email.trim().toLowerCase() : null;
    } catch {
      return null;
    }
  }

  // Fallback JWT payload decode if VITE_FIREBASE_API_KEY is not set in Vercel env
  try {
    const parts = idToken.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8")) as {
      email?: string;
      exp?: number;
    };
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload.email ? payload.email.trim().toLowerCase() : null;
  } catch {
    return null;
  }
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