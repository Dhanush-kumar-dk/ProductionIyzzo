import type { VercelRequest, VercelResponse } from "@vercel/node";
import trackingId from "./_site/tracking-id.js";
import alertSubscribe from "./_site/alert-subscribe.js";
import visit from "./_site/visit.js";
import consent from "./_site/consent.js";

/**
 * One serverless function for the small public endpoints (Vercel Hobby allows 12
 * functions per deploy). vercel.json rewrites the public URLs here:
 *   /api/tracking-id     -> ?action=tracking-id     (signed-in user's Amazon tag)
 *   /api/alert-subscribe -> ?action=alert-subscribe (price-drop alert email)
 *   /api/visit           -> ?action=visit           (dashboard visitor counter)
 *   /api/consent         -> ?action=consent         (DPDP age + marketing consent)
 */
type Handler = (req: VercelRequest, res: VercelResponse) => unknown;

const ROUTES: Record<string, Handler> = {
  "tracking-id": trackingId as Handler,
  "alert-subscribe": alertSubscribe,
  visit: visit as Handler,
  consent: consent as Handler,
};

export default async function siteRouter(req: VercelRequest, res: VercelResponse) {
  const route = ROUTES[String(req.query.action || "")];
  if (!route) return res.status(404).json({ error: "Not found." });
  return route(req, res);
}
