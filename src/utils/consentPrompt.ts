/**
 * Tiny store behind the "confirm your age" prompt shown after sign-in to users who have not
 * yet agreed to the current privacy notice. No Firebase import here, so the prompt can live in
 * the main bundle while the code that talks to the server (utils/consent.ts) loads on demand.
 */
import { useSyncExternalStore } from "react";

/** Version (date) of the privacy notice. Bump it when the notice changes materially:
 *  every signed-in user is then asked to agree again. */
export const NOTICE_VERSION = "2026-12-15";

/* ── Choice made on the sign-up form, parked until Firebase finishes signing the user in ── */

const PENDING_KEY = "yn_pending_consent";

export function setPendingConsent(marketing: boolean): void {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ marketing, at: Date.now() }));
  } catch {
    // storage blocked: the prompt simply asks again after sign-in
  }
}

export function clearPendingConsent(): void {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // ignore
  }
}

/** A choice made on the sign-up form in the last 15 minutes, if any (read once). */
export function takePendingConsent(): { marketing: boolean } | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { marketing?: unknown; at?: unknown };
    if (typeof p.at !== "number" || Date.now() - p.at > 15 * 60_000) return null;
    return { marketing: p.marketing === true };
  } catch {
    return null;
  }
}

/* ── The prompt ── */

export interface ConsentPromptResult {
  agreed: boolean;
  marketing: boolean;
  /** The user said they are under 18. */
  underage?: boolean;
}

interface PromptState {
  open: boolean;
  defaultMarketing: boolean;
}

let state: PromptState = { open: false, defaultMarketing: false };
let resolver: ((r: ConsentPromptResult) => void) | null = null;
const listeners = new Set<() => void>();

function set(next: PromptState) {
  state = next;
  listeners.forEach((l) => l());
}

/** Opens the prompt and resolves with the user's answer. */
export function requestConsent(defaultMarketing: boolean): Promise<ConsentPromptResult> {
  resolver?.({ agreed: false, marketing: false }); // a newer request replaces an older one
  return new Promise((resolve) => {
    resolver = resolve;
    set({ open: true, defaultMarketing });
  });
}

export function answerConsent(result: ConsentPromptResult): void {
  const r = resolver;
  resolver = null;
  set({ open: false, defaultMarketing: false });
  r?.(result);
}

export function useConsentPrompt(): PromptState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state
  );
}
