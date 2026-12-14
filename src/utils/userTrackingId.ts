/**
 * Per-user Amazon tracking IDs.
 *
 * Every signed-in user owns one tracking ID from the pool in Supabase
 * (public.tracking_ids, see supabase/tracking_ids.sql). The server assigns it on the
 * user's first sign-in (/api/tracking-id) and always returns the same one afterwards.
 * It is cached in localStorage under "trackingId", which getActiveTrackingId() in
 * utils/affiliate.ts reads when building every Amazon link. Signed-out visitors use
 * the site default tag.
 */
import type { User } from "firebase/auth";
import { API_BASE_URL, DEFAULT_PARTNER_TAG, isValidAssociateTag } from "../config/api";
import { getActiveTrackingId, isAmazonHost } from "./affiliate";

const TAG_KEY = "trackingId";
const OWNER_KEY = "trackingIdUid"; // whose tag is cached, so a shared browser never mixes users

export const TRACKING_STORAGE_KEYS = [TAG_KEY, OWNER_KEY];

export function clearUserTrackingId(): void {
  try {
    TRACKING_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // storage blocked
  }
}

let inFlight: { uid: string; promise: Promise<string | null> } | null = null;

/**
 * Makes sure the signed-in user's own tracking ID is cached. Safe to call on every
 * auth-state change: concurrent calls for the same user share one request.
 */
export function syncUserTrackingId(user: User): Promise<string | null> {
  if (inFlight?.uid === user.uid) return inFlight.promise;

  // A tag cached for someone else (shared device) must not be used for this user.
  try {
    if (localStorage.getItem(OWNER_KEY) !== user.uid) clearUserTrackingId();
  } catch {
    // storage blocked
  }

  const promise = (async () => {
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE_URL}/api/tracking-id`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { trackingId?: unknown };
      if (typeof data.trackingId === "string" && isValidAssociateTag(data.trackingId)) {
        localStorage.setItem(TAG_KEY, data.trackingId);
        localStorage.setItem(OWNER_KEY, user.uid);
        return data.trackingId;
      }
      return null;
    } catch (err) {
      // Offline / server down: links keep the cached tag (same user) or the default.
      console.warn("Tracking ID sync skipped:", err);
      return null;
    } finally {
      inFlight = null;
    }
  })();

  inFlight = { uid: user.uid, promise };
  return promise;
}

let refresherInstalled = false;

/**
 * Amazon links are built when a component renders, which can be before the user's
 * tracking ID arrives (first sign-in). Just before a click opens such a link, swap the
 * site default tag for the user's own, so the purchase is credited to the right ID.
 */
export function installAffiliateLinkRefresher(): void {
  if (refresherInstalled || typeof document === "undefined") return;
  refresherInstalled = true;

  const refresh = (event: Event) => {
    const target = event.target as Element | null;
    const link = target?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link) return;
    let url: URL;
    try {
      url = new URL(link.href);
    } catch {
      return;
    }
    if (!isAmazonHost(url.hostname) || url.searchParams.get("tag") !== DEFAULT_PARTNER_TAG) return;
    const active = getActiveTrackingId();
    if (active === DEFAULT_PARTNER_TAG) return;
    url.searchParams.set("tag", active);
    link.href = url.toString();
  };

  // Capture phase: runs before the browser follows the link and before React handlers.
  document.addEventListener("click", refresh, true);
  document.addEventListener("auxclick", refresh, true); // middle-click / new tab
  document.addEventListener("contextmenu", refresh, true); // "Open in new tab" / copy link
}
