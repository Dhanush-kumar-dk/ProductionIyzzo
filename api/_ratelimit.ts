import type { VercelRequest, VercelResponse } from "@vercel/node";

interface Opts { limit: number; windowMs: number; keyPrefix: string; failClosed?: boolean; customKey?: string }
interface Result { success: boolean; limit: number; remaining: number; resetTime: number; retryAfter: number }

const mem = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: VercelRequest): string {
  const h = (k: string) => {
    const v = req.headers[k];
    return Array.isArray(v) ? v[0] : v;
  };
  return (
    h("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    h("x-real-ip") ||
    req.socket?.remoteAddress ||
    "unknown"
  );
}

async function upstash(key: string, limit: number, windowSec: number): Promise<Result | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, windowSec, "NX"], ["TTL", key]]),
    });
    if (!r.ok) return null;
    const out = (await r.json()) as Array<{ result?: number }>;
    const count = Number(out[0]?.result ?? 1);
    const ttl = Math.max(1, Number(out[2]?.result ?? windowSec));
    return { success: count <= limit, limit, remaining: Math.max(0, limit - count), resetTime: Date.now() + ttl * 1000, retryAfter: ttl };
  } catch {
    return null;
  }
}

function memory(key: string, limit: number, windowMs: number): Result {
  const now = Date.now();
  if (mem.size > 5000) for (const [k, v] of mem) if (v.resetAt <= now) mem.delete(k);
  let rec = mem.get(key);
  if (!rec || rec.resetAt <= now) { rec = { count: 0, resetAt: now + windowMs }; mem.set(key, rec); }
  rec.count++;
  return {
    success: rec.count <= limit, limit, remaining: Math.max(0, limit - rec.count),
    resetTime: rec.resetAt, retryAfter: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
  };
}

export async function applyRateLimit(req: VercelRequest, res: VercelResponse, o: Opts): Promise<boolean> {
  const key = `${o.keyPrefix}:${o.customKey ?? getClientIp(req)}`;
  let result = await upstash(key, o.limit, Math.ceil(o.windowMs / 1000));
  if (!result) {
    if (o.failClosed && process.env.VERCEL_ENV === "production") {
      res.status(503).json({ success: false, error: "Service temporarily unavailable." });
      return false;
    }
    result = memory(key, o.limit, o.windowMs);
  }
  res.setHeader("X-RateLimit-Limit", String(result.limit));
  res.setHeader("X-RateLimit-Remaining", String(result.remaining));
  res.setHeader("X-RateLimit-Reset", String(Math.ceil(result.resetTime / 1000)));
  if (!result.success) {
    res.setHeader("Retry-After", String(result.retryAfter));
    res.status(429).json({ success: false, error: "Too many requests.", retryAfter: result.retryAfter });
    return false;
  }
  return true;
}