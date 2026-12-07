import type { VercelRequest } from "@vercel/node";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { timingSafeEqual } from "node:crypto";

const PROJECT = "drop-e7d21";
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export interface AuthUser { uid: string; email?: string }

export async function verifyFirebaseUser(req: VercelRequest): Promise<AuthUser | null> {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  try {
    const { payload } = await jwtVerify(h.slice(7), JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT}`,
      audience: PROJECT,
    });
    if (!payload.sub) return null;
    return { uid: payload.sub, email: typeof payload.email === "string" ? payload.email : undefined };
  } catch {
    return null;
  }
}

export function isAdmin(req: VercelRequest, user: AuthUser | null): boolean {
  const key = process.env.ADMIN_API_KEY;
  const given = req.headers["x-admin-key"];
  if (key && typeof given === "string") {
    const a = Buffer.from(given), b = Buffer.from(key);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return !!user?.email && admins.includes(user.email.toLowerCase());
}