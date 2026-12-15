/** Fired by the footer's "Cookie settings" link to reopen the cookie banner (give or withdraw consent). */
export const COOKIE_SETTINGS_EVENT = "yn:cookie-settings";

export function openCookieSettings(): void {
  window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
}
