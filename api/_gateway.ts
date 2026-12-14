import crypto from "crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyRateLimit, getClientIp } from "./_ratelimit.js";
import { requireAdminRequest } from "./_adminAuth.js";

export interface GatewayRateLimitOptions {
  limit?: number;
  windowMs?: number;
  keyPrefix?: string;
}

export interface GatewayOptions {
  allowedMethods?: string[];
  rateLimit?: GatewayRateLimitOptions | null;
  requireAdmin?: boolean;
  requireAuth?: boolean;
  name?: string;
}

/** Request as seen by a handler behind withGateway({ requireAdmin: true }). */
export type GatewayRequest = VercelRequest & {
  /** Email of the verified admin; null when the caller used the static ADMIN_API_KEY. */
  adminEmail?: string | null;
};

export type GatewayHandler = (
  req: VercelRequest,
  res: VercelResponse
) => Promise<unknown> | unknown;

/** Constant-time string compare, so response timing does not leak the key. */
function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function withGateway(handler: GatewayHandler, options: GatewayOptions = {}) {
  const {
    allowedMethods = ["GET", "POST", "OPTIONS"],
    rateLimit = null,
    requireAdmin = false,
    requireAuth = false,
    name = "api-route",
  } = options;

  return async function (req: VercelRequest, res: VercelResponse): Promise<void> {
    const startTime = Date.now();
    const requestId = crypto.randomUUID
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const ip = getClientIp(req);

    // Standard CORS headers (avoid '*' + Allow-Credentials:true which browsers reject)
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
    // Only our own domains. A bare *.vercel.app match would trust every Vercel app on the internet.
    if (origin && /^https:\/\/(www\.)?yearnit\.in$/i.test(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
    } else {
      res.setHeader("Access-Control-Allow-Origin", "*");
    }
    res.setHeader("Access-Control-Allow-Methods", allowedMethods.join(", "));
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, apikey, x-admin-key, X-CSRF-Token, X-Requested-With, Accept"
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Request-Id", requestId);

    // Express-like compatibility wrapper for Vercel functions
    if (typeof res.status !== "function") {
      res.status = (code: number) => {
        res.statusCode = code;
        return res;
      };
    }
    if (typeof res.json !== "function") {
      res.json = (data: unknown) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(data));
        return res;
      };
    }

    // 1. Handle HTTP OPTIONS preflight
    if (req.method === "OPTIONS") {
      res.status(200).end();
      return;
    }

    // 2. Validate Allowed HTTP Methods
    const method = req.method || "GET";
    if (!allowedMethods.includes(method)) {
      res.setHeader("Allow", allowedMethods.join(", "));
      res.status(405).json({
        success: false,
        error: `Method ${method} not allowed. Allowed: ${allowedMethods.join(", ")}`,
        requestId,
      });
      return;
    }

    // 3. Apply Centralized Rate Limiting if specified
    if (rateLimit) {
      const allowed = await applyRateLimit(req, res, {
        limit: rateLimit.limit || 30,
        windowMs: rateLimit.windowMs || 60000,
        keyPrefix: rateLimit.keyPrefix || name,
      });
      if (!allowed) {
        console.warn(`[Gateway:RateLimit] IP ${ip} exceeded limit on ${name}`);
        return;
      }
    }

    // 4. Enforce Admin Verification (Static Admin API Key OR Firebase Token + Supabase admins table)
    if (requireAdmin) {
      const authHeader = req.headers["authorization"] || "";
      const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      // Header only: a key in the query string ends up in logs and Referer headers.
      const customKey = req.headers["x-admin-key"] as string | undefined;
      const providedKey = customKey || bearerToken;

      const staticAdminKey = process.env.ADMIN_API_KEY;
      const matchesStaticKey = Boolean(staticAdminKey && providedKey && safeEqual(providedKey, staticAdminKey));

      if (matchesStaticKey) {
        (req as GatewayRequest).adminEmail = null; // trusted server-to-server caller, no person
      } else {
        const adminEmail = await requireAdminRequest(req, res);
        if (!adminEmail) {
          console.warn(`[Gateway:Auth] Unauthorized admin access attempt from IP ${ip} on ${name}`);
          return;
        }
        // Handlers read the verified admin from here instead of checking the token again.
        (req as GatewayRequest).adminEmail = adminEmail;
      }
    }

    // 5. Enforce User Authorization Header
    if (requireAuth) {
      const authHeader = req.headers["authorization"];
      if (!authHeader) {
        res.status(401).json({
          success: false,
          error: "Unauthorized. Missing Authorization header.",
          requestId,
        });
        return;
      }
    }

    // 6. Execute Handler with timing and unified error boundary
    try {
      await handler(req, res);
      const duration = Date.now() - startTime;
      if (!res.headersSent) {
        res.setHeader("X-Response-Time-Ms", String(duration));
      }
    } catch (err) {
      const duration = Date.now() - startTime;
      console.error(
        `[Gateway:Error] Uncaught exception in ${name} (${duration}ms) [${requestId}]:`,
        err
      );

      if (!res.headersSent) {
        res.setHeader("X-Response-Time-Ms", String(duration));
        res.status(500).json({
          success: false,
          error: "An internal server error occurred.",
          requestId,
        });
      }
    }
  };
}