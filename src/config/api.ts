/**
 * Client-side configuration.
 *
 * Everything in this file ships to the browser. Never put a secret here or in
 * any `VITE_*` variable: Vite inlines those into the public bundle.
 * Amazon Creators API / PA-API credentials belong on the server only
 * (e.g. `AMAZON_CLIENT_ID` / `AMAZON_CLIENT_SECRET` without the VITE_ prefix).
 */

export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string) ||
  (typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:3000"
    : "");

/**
 * Amazon Associates store/tracking IDs end in a marketplace suffix such as "-21".
 * Underscores are allowed: many of Yearnit's assigned tracking IDs use them
 * (e.g. "z8pqz_l1jv-21"; see supabase/tracking_ids.sql).
 */
const ASSOCIATE_TAG_PATTERN = /^[a-z0-9][a-z0-9_-]{1,60}-\d{2}$/i;

export function isValidAssociateTag(tag: string | null | undefined): tag is string {
  return typeof tag === "string" && ASSOCIATE_TAG_PATTERN.test(tag.trim());
}

const envTag = (import.meta.env.VITE_DEFAULT_PARTNER_TAG as string | undefined)?.trim();

/**
 * The one Associates tag used for every outbound Amazon link.
 * (Previously two files disagreed: one used "dk29112306-21", the other
 * "dk29112306-21.izzyo_app", which is not a valid Associates tag.)
 */
export const DEFAULT_PARTNER_TAG: string = isValidAssociateTag(envTag) ? envTag : "dk29112306-21";

/** Kept for backwards compatibility with existing imports. */
export const BASE_PARTNER_TAG: string = DEFAULT_PARTNER_TAG;

export const SITE_URL = "https://yearnit.in";
