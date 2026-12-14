import { SUPABASE_URL, SUPABASE_SERVICE_KEY } from "./_adminAuth.js";

/**
 * Map of Amazon tracking ID (lower-case) -> user email, used to credit orders to users.
 *
 * Sources, later ones win:
 *  1. public.userjoins (legacy manual links)
 *  2. public.tracking_ids (IDs assigned automatically at sign-in; supabase/tracking_ids.sql)
 * A source that is missing or fails is skipped, so reports still work with the other one.
 */
export async function loadTrackingUserMap(): Promise<Record<string, string>> {
  const headers = { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` };
  const map: Record<string, string> = {};

  const load = async (path: string, tagKey: string, emailKey: string) => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers, signal: AbortSignal.timeout(8000) });
      if (!r.ok) {
        console.warn(`tracking map: ${path.split("?")[0]} returned ${r.status}`);
        return;
      }
      for (const row of (await r.json()) as Array<Record<string, unknown>>) {
        const tag = row[tagKey];
        const email = row[emailKey];
        if (typeof tag === "string" && typeof email === "string" && tag.trim() && email.trim()) {
          map[tag.trim().toLowerCase()] = email.trim();
        }
      }
    } catch (err) {
      console.warn(`tracking map: ${path.split("?")[0]} failed:`, err instanceof Error ? err.message : err);
    }
  };

  await load("userjoins?select=email,trackingid", "trackingid", "email");
  await load("tracking_ids?select=tracking_id,assigned_email&assigned_email=not.is.null", "tracking_id", "assigned_email");
  return map;
}
