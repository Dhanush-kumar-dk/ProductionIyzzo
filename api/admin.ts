import type { VercelRequest, VercelResponse } from "@vercel/node";
import checkAdmin from "./_admin/check-admin.js";
import getOrders from "./_admin/getorders.js";
import sendOrderData from "./_admin/sendorderdata.js";
import syncJoins from "./_admin/syncjoins.js";
import stats from "./_admin/stats.js";
import users from "./_admin/users.js";
import { setCors } from "./_adminAuth.js";

/**
 * One serverless function for every admin endpoint.
 *
 * Vercel's Hobby plan deploys at most 12 functions; going over made every deploy fail.
 * Handlers live in api/_admin/ ("_" = not a function of its own) and vercel.json keeps
 * the old URLs working by rewriting them here with ?action=...:
 *   /check-admin, /api/check-admin        -> check-admin
 *   /getorders, /api/getorders            -> getorders
 *   /sendorderdata, /api/sendorderdata    -> sendorderdata
 *   /syncjoins, /api/syncjoins            -> syncjoins
 *   /api/admin?action=stats | users       -> live dashboard data
 * Each handler does its own admin check.
 */
type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

const ROUTES: Record<string, Handler> = {
  "check-admin": checkAdmin,
  getorders: getOrders,
  sendorderdata: sendOrderData as Handler,
  syncjoins: syncJoins as Handler,
  stats,
  users,
};

export default async function adminRouter(req: VercelRequest, res: VercelResponse) {
  const action = String(req.query.action || "");
  const route = ROUTES[action];
  if (!route) {
    setCors(res, "GET, POST, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    return res.status(404).json({ error: "Unknown admin action." });
  }
  if (req.method === "OPTIONS" && (action === "stats" || action === "users")) {
    setCors(res, "GET, OPTIONS");
    return res.status(204).end();
  }
  if (action === "stats" || action === "users") {
    setCors(res, "GET, OPTIONS");
    res.setHeader("Cache-Control", "no-store");
  }
  return route(req, res);
}
