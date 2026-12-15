/**
 * DPDP consent for accounts: "I am 18 or older and agree to the privacy notice" (required)
 * and "send me deal & offer emails" (separate, optional, unticked by default).
 *
 * Flow:
 *  - On the "Create account" tab the user ticks the boxes; Login parks the choice in
 *    sessionStorage (it survives Google's redirect sign-in) before calling Firebase.
 *  - On every sign-in TopBar calls ensureConsent(): a parked choice is saved; otherwise we ask
 *    the server whether this user already agreed to the current notice, and if not, show
 *    ConsentPrompt. Declining signs the user out.
 *  - Saved server-side in public.consent_records via /api/consent (supabase/consents.sql).
 * The server calls live here (this file pulls in Firebase); the prompt store and the
 * firebase-free helpers are in consentPrompt.ts.
 */
import { API_BASE_URL } from "../config/api";
import { authFetch } from "./authFetch";
import { NOTICE_VERSION, requestConsent, takePendingConsent } from "./consentPrompt";

export { NOTICE_VERSION };

export interface ConsentState {
  ageConfirmed: boolean;
  marketing: boolean;
  noticeVersion: string;
  createdAt?: string;
}

export type ConsentSource = "signup" | "prompt" | "settings";

const URL = `${API_BASE_URL}/api/consent`;

/** The signed-in user's current consent; null if never given. Throws if the server can't answer. */
export async function fetchConsent(): Promise<ConsentState | null> {
  const res = await authFetch(URL, { method: "GET" });
  if (!res.ok) throw new Error(`consent ${res.status}`);
  const data = (await res.json()) as { consent: ConsentState | null };
  return data.consent;
}

export async function saveConsent(marketing: boolean, source: Exclude<ConsentSource, "settings">): Promise<ConsentState> {
  return post({ ageConfirmed: true, marketing, noticeVersion: NOTICE_VERSION, source });
}

/** Change only the marketing choice (Profile -> Notifications). */
export async function saveMarketingChoice(marketing: boolean): Promise<ConsentState> {
  return post({ marketing, source: "settings" });
}

async function post(body: Record<string, unknown>): Promise<ConsentState> {
  const res = await authFetch(URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { consent?: ConsentState; error?: string };
  if (!res.ok || !data.consent) throw new Error(data.error || `consent ${res.status}`);
  return data.consent;
}

export const isCurrent = (c: ConsentState | null): boolean =>
  !!c && c.ageConfirmed && c.noticeVersion === NOTICE_VERSION;

let checking: { uid: string; promise: Promise<boolean> } | null = null;

/**
 * Called on every sign-in (TopBar's auth listener). Resolves true when the user has agreed to
 * the current notice (saving a choice made on the sign-up form, or asking now), false when they
 * declined or said they are under 18; the caller then signs them out.
 * If the consent service itself is down we let the user in rather than lock everyone out, and
 * ask again on the next sign-in.
 */
export function ensureConsent(uid: string): Promise<boolean> {
  if (checking?.uid === uid) return checking.promise;
  const promise = (async () => {
    const pending = takePendingConsent();
    if (pending) {
      try {
        await saveConsent(pending.marketing, "signup");
        return true;
      } catch (err) {
        console.warn("Consent from sign-up not saved, asking again:", err);
      }
    }

    let current: ConsentState | null;
    try {
      current = await fetchConsent();
    } catch (err) {
      console.warn("Consent check unavailable:", err);
      return true;
    }
    if (isCurrent(current)) return true;

    const answer = await requestConsent(current?.marketing ?? pending?.marketing ?? false);
    if (!answer.agreed) return false;
    try {
      await saveConsent(answer.marketing, "prompt");
    } catch (err) {
      console.warn("Consent not saved; will ask again next sign-in:", err);
    }
    return true;
  })().finally(() => {
    if (checking?.uid === uid) checking = null;
  });
  checking = { uid, promise };
  return promise;
}
