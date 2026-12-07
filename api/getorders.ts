import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyRateLimit } from "./_ratelimit.js";
import {
  SUPABASE_URL,
  SUPABASE_SERVICE_KEY,
  setCors,
  requireAdminRequest,
} from "./_adminAuth.js";

interface UserJoinRow {
  email: string;
  trackingid: string;
}

interface RawOrderRow {
  id: string | number;
  email?: string;
  trackingID?: string;
  tracking_id?: string;
  productTitle?: string;
  item_name?: string;
  category?: string;
  asin?: string;
  seller?: string;
  created_at?: string;
  itemsShipped?: string | number;
  items_shipped?: string | number;
  revenue?: string | number;
  advertisingFee?: string | number;
  fees?: string | number;
  device_type?: string;
  direct_sale?: string;
  status?: boolean;
  upiID?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCors(res, "GET, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed. Use GET." });
  }

  const allowed = await applyRateLimit(req, res, {
    limit: 30,
    windowMs: 60 * 1000,
    keyPrefix: "orders",
  });
  if (!allowed) return;

  const adminEmail = await requireAdminRequest(req, res);
  if (!adminEmail) return;

  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
  res.setHeader("Pragma", "no-cache");

  try {
    // 1. Fetch userjoins to map tracking tags to user emails
    const userMap: Record<string, string> = {};
    try {
      const uRes = await fetch(`${SUPABASE_URL}/rest/v1/userjoins?select=email,trackingid`, {
        headers: {
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        },
      });
      if (uRes.ok) {
        const joins = (await uRes.json()) as UserJoinRow[];
        joins.forEach((j) => {
          if (j.trackingid && j.email) {
            userMap[j.trackingid.trim().toLowerCase()] = j.email.trim();
          }
        });
      }
    } catch (err) {
      console.warn("Could not load userjoins:", err instanceof Error ? err.message : err);
    }

    // 2. Fetch orders from Supabase
    const ordersRes = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=*&order=created_at.desc`, {
      headers: {
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      },
    });

    if (!ordersRes.ok) {
      const errText = await ordersRes.text();
      console.error("Failed to query orders from Supabase:", errText);
      return res.status(500).json({ error: "Failed to query orders from database", details: errText });
    }

    const rawOrders = (await ordersRes.json()) as RawOrderRow[];

    // 3. Normalize orders for frontend
    const formattedOrders = rawOrders.map((o) => {
      let meta: Record<string, unknown> = {};
      if (o.upiID && typeof o.upiID === "string" && o.upiID.startsWith("{")) {
        try {
          meta = JSON.parse(o.upiID) as Record<string, unknown>;
        } catch {
          // ignore malformed JSON
        }
      }

      const rawTag = o.trackingID || o.tracking_id || "dk29112306-21";
      const cleanTag = rawTag.trim().toLowerCase();
      const email = userMap[cleanTag] || o.email || "unassigned@yearnit.in";

      const shipped = parseInt(String(o.itemsShipped ?? o.items_shipped ?? "1"), 10) || 1;
      const rev = parseFloat(String(o.revenue ?? "0")) || 0;
      const fee = parseFloat(String(o.advertisingFee ?? o.fees ?? "0")) || 0;
      const price = meta.price
        ? parseFloat(String(meta.price))
        : rev && shipped
          ? rev / shipped
          : 0;

      return {
        id: o.id,
        email,
        tracking_id: rawTag,
        item_name: o.productTitle || o.item_name || "Amazon Partner Item",
        category: String(meta.category || o.category || "General"),
        asin: String(meta.asin || o.asin || "—"),
        seller: String(meta.seller || o.seller || "Amazon Retail"),
        date: String(
          meta.date ||
            (o.created_at ? o.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10))
        ),
        price,
        items_shipped: shipped,
        returns: meta.returns !== undefined ? Number(meta.returns) : 0,
        revenue: rev,
        fees: fee,
        device_type: String(meta.device_type || o.device_type || "Mobile Phone"),
        direct_sale: String(meta.direct_sale || o.direct_sale || "Y"),
        status: o.status === true,
      };
    });

    return res.status(200).json(formattedOrders);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Exception in getorders handler:", err);
    return res.status(500).json({ error: "Internal server error fetching orders", details: message });
  }
}