import type { VercelRequest, VercelResponse } from "@vercel/node";
import { withGateway } from "./_gateway.js";
import { SUPABASE_URL, SUPABASE_SERVICE_KEY } from "./_adminAuth.js";

interface UserJoinRow {
  email: string;
  trackingid: string;
}

interface OrderSyncRow {
  id: string | number;
  trackingID?: string;
  email?: string;
}

// Admin access is enforced once, by withGateway({ requireAdmin: true }) below.
async function syncJoinsHandler(req: VercelRequest, res: VercelResponse) {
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

    if (!oRes.ok) {
      console.error("syncjoins: failed to load orders", oRes.status);
      return res.status(502).json({ error: "Could not load orders." });
    }

    const orders = (await oRes.json()) as OrderSyncRow[];
    const updates = orders.flatMap((order) => {
      const expectedEmail = userMap[(order.trackingID || "").trim().toLowerCase()];
      return expectedEmail && order.email !== expectedEmail ? [{ id: order.id, email: expectedEmail }] : [];
    });

    // Patch in small parallel batches, and count only the writes that actually succeeded.
    let syncCount = 0;
    let failed = 0;
    const BATCH = 10;
    for (let i = 0; i < updates.length; i += BATCH) {
      const results = await Promise.allSettled(
        updates.slice(i, i + BATCH).map((u) =>
          fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${encodeURIComponent(String(u.id))}`, {
            method: "PATCH",
            headers: {
              apikey: SUPABASE_SERVICE_KEY,
              Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email: u.email }),
            signal: AbortSignal.timeout(8000),
          })
        )
      );
      for (const r of results) {
        if (r.status === "fulfilled" && r.value.ok) syncCount++;
        else failed++;
      }
    }

    return res.status(200).json({
      success: failed === 0,
      message: `Database synchronization complete! ${syncCount} order tracking links updated${failed ? `, ${failed} failed` : ""}.`,
      count: syncCount,
      failed,
    });
  } catch (err) {
    console.error("Exception in syncjoins handler:", err);
    return res.status(500).json({ error: "Internal server error during sync" });
  }
}

export default withGateway(syncJoinsHandler, {
  name: "syncjoins",
  allowedMethods: ["POST"],
  requireAdmin: true,
  rateLimit: { limit: 10, windowMs: 60000, keyPrefix: "syncjoins" },
});