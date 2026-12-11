/**
 * Amazon affiliate helpers: tracking tag, ASIN parsing and affiliate URL building.
 * Links go straight to amazon.in (no cloaking or redirects), per the Associates
 * Operating Agreement.
 */
import { DEFAULT_PARTNER_TAG, BASE_PARTNER_TAG, isValidAssociateTag } from "../config/api";

export { DEFAULT_PARTNER_TAG, BASE_PARTNER_TAG };

const TRACKING_ID_KEY = "trackingId";

/**
 * Active tracking ID: a per-user tag stored after login, else the site default.
 * A stored value that isn't a valid Associates tag is ignored, so a bad value
 * (e.g. the old "…-21.izzyo_app" default) can no longer strip commission from links.
 */
export function getActiveTrackingId(): string {
  if (typeof window === "undefined") return DEFAULT_PARTNER_TAG;
  try {
    const stored = localStorage.getItem(TRACKING_ID_KEY)?.trim();
    if (isValidAssociateTag(stored)) return stored;
    if (stored) localStorage.removeItem(TRACKING_ID_KEY);
  } catch {
    // Storage blocked (Safari private mode etc.) - fall through to the default.
  }
  return DEFAULT_PARTNER_TAG;
}

/** Extract a 10-character Amazon ASIN from any URL or string. */
export function extractAsin(input: string): string | null {
  if (!input) return null;
  const match = input.match(/(?:\/dp\/|\/gp\/product\/|\/ASIN\/|^)([A-Z0-9]{10})(?:[/?&#]|$)/i);
  return match?.[1] ? match[1].toUpperCase() : null;
}

function resolveTag(customTag?: string | null): string {
  return isValidAssociateTag(customTag) ? customTag.trim() : getActiveTrackingId();
}

/**
 * Build (or re-tag) an Amazon affiliate URL. Idempotent: running it twice on the
 * same URL gives the same result, so callers don't need to track whether a URL
 * was already tagged.
 */
export function buildAffiliateUrl(rawUrl: string, customTag?: string | null): string {
  const tag = resolveTag(customTag);
  const input = rawUrl?.trim();

  if (!input) return `https://www.amazon.in/?tag=${encodeURIComponent(tag)}`;

  if (/^[A-Z0-9]{10}$/i.test(input)) {
    return `https://www.amazon.in/dp/${input.toUpperCase()}?tag=${encodeURIComponent(tag)}`;
  }

  try {
    const parsed = new URL(input.startsWith("http") ? input : `https://${input}`);
    parsed.searchParams.set("tag", tag);
    return parsed.toString();
  } catch {
    const asin = extractAsin(input);
    if (asin) return `https://www.amazon.in/dp/${asin}?tag=${encodeURIComponent(tag)}`;
    const separator = input.includes("?") ? "&" : "?";
    return `${input}${separator}tag=${encodeURIComponent(tag)}`;
  }
}

/** Amazon search link with the active tracking tag. */
export function buildMarketplaceSearchUrl(keyword: string, customTag?: string | null): string {
  return `https://www.amazon.in/s?k=${encodeURIComponent(keyword)}&tag=${encodeURIComponent(resolveTag(customTag))}`;
}

export const buildAmazonSearchUrl = buildMarketplaceSearchUrl;
