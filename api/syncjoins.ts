import type { VercelRequest, VercelResponse } from "@vercel/node";
import { withGateway } from "./_gateway.js";
import {
  SUPABASE_URL,
  SUPABASE_SERVICE_KEY,
  requireAdminRequest,
} from "./_adminAuth.js";

interface UserJoinRow {
  email: string;
  trackingid: string;
}

interface OrderSyncRow {
  id: string | number;
  trackingID?: string;
  email?: string;
}

async function syncJoinsHandler(req: VercelRequest, res: VercelResponse) {
  const adminEmail = await requireAdminRequest(req, res);
  if (!adminEmail) return;

  try {
    // 1. Fetch userjoins
    const uRes = await fetch(`${SUPABASE_URL}/rest/v1/userjoins?select=email,trackingid`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      },
    });

    const userMap: Record<string, string> = {};
    if (uRes.ok) {
      const joins = (await uRes.json()) as UserJoinRow[];
      joins.forEach((j) => {
        if (j.trackingid && j.email) {
          userMap[j.trackingid.trim().toLowerCase()] = j.email.trim();
        }
      });
    }

    // 2. Fetch orders
    const oRes = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=id,trackingID,email`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      },
    });

    let syncCount = 0;
    if (oRes.ok) {
      const orders = (await oRes.json()) as OrderSyncRow[];
      for (const order of orders) {
        const cleanTag = (order.trackingID || "").trim().toLowerCase();
        const expectedEmail = userMap[cleanTag];
        if (expectedEmail && order.email !== expectedEmail) {
          syncCount++;
          await fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(String(order.id))}`, {
            method: "PATCH",
            headers: {
              apikey: SUPABASE_SERVICE_KEY,
              Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email: expectedEmail }),
          });
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `Database synchronization complete! ${syncCount} order tracking links updated.`,
      count: syncCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Exception in syncjoins handler:", err);
    return res.status(500).json({ error: "Internal server error during sync", details: message });
  }
}

export default withGateway(syncJoinsHandler, {
  name: "syncjoins",
  allowedMethods: ["GET", "POST"],
  requireAdmin: true,
  rateLimit: { limit: 10, windowMs: 60000, keyPrefix: "syncjoins" },
});