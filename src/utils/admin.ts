import { User } from "firebase/auth";
import { supabase } from "../supabase";
import { API_BASE_URL } from "../config/api";

/**
 * Always returns false for synchronous UI hints until async verification completes.
 * Prevents stale localStorage flags from unlocking admin UI.
 */
export function isEmailAdmin(_email?: string | null): boolean {
  return false;
}

const CACHE_MS = 60_000; // how long a verified answer is reused for the same signed-in user
const BACKEND_TIMEOUT_MS = 3500;

/** Last answer per Firebase uid, plus checks in progress so parallel callers share one. */
const cache = new Map<string, { at: number; value: boolean }>();
const inflight = new Map<string, Promise<boolean>>();

function setAdminFlag(isAdmin: boolean) {
  if (isAdmin) localStorage.setItem("isAdmin", "true");
  else localStorage.removeItem("isAdmin");
}

/** Forget cached answers, e.g. after changing someone's admin role. Sign-out clears it automatically. */
export function clearAdminCache(): void {
  cache.clear();
}

/**
 * Verifies admin status against Firebase custom claims, the Supabase
 * `public.is_admin_email` RPC and, only if that RPC fails, the backend
 * `/api/check-admin` endpoint. Never trusts stale localStorage.
 *
 * Results are cached per user for 60 s and simultaneous calls share one check,
 * so several admin pages/components mounting together cost a single round of requests.
 */
export function verifyIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.email) {
    cache.clear();
    setAdminFlag(false);
    return Promise.resolve(false);
  }

  const hit = cache.get(user.uid);
  if (hit && Date.now() - hit.at < CACHE_MS) return Promise.resolve(hit.value);

  let pending = inflight.get(user.uid);
  if (!pending) {
    pending = runChecks(user)
      .then(({ value, definitive }) => {
        // Cache "yes", and a "no" only when a check actually answered (not a network failure,
        // which would lock a real admin out). Without the negative cache every signed-in
        // non-admin paid an RPC round-trip on each page navigation.
        if (value || definitive) cache.set(user.uid, { at: Date.now(), value });
        setAdminFlag(value);
        return value;
      })
      .finally(() => inflight.delete(user.uid));
    inflight.set(user.uid, pending);
  }
  return pending;
}

/** `definitive` is true when some check gave a real answer, false when every check failed. */
async function runChecks(user: User): Promise<{ value: boolean; definitive: boolean }> {
  const cleanEmail = user.email!.trim().toLowerCase();

  // 1 + 2 in parallel: Firebase claims (usually local, no network) and the Supabase RPC.
  const [claimsResult, rpcResult] = await Promise.allSettled([
    user.getIdTokenResult(),
    supabase.rpc("is_admin_email", { check_email: cleanEmail }),
  ]);

  // 1. Firebase custom claim wins outright.
  let token: string | undefined;
  if (claimsResult.status === "fulfilled") {
    if (claimsResult.value.claims?.admin === true) return { value: true, definitive: true };
    token = claimsResult.value.token;
  } else {
    console.warn("Could not inspect Firebase custom claims:", claimsResult.reason);
  }

  // 2. Supabase RPC answer is authoritative when it succeeds.
  if (rpcResult.status === "fulfilled") {
    const { data, error } = rpcResult.value;
    if (!error && typeof data === "boolean") return { value: data, definitive: true };
    if (error) console.warn("Supabase is_admin_email RPC error:", error);
  } else {
    console.warn("Supabase is_admin_email RPC check failed:", rpcResult.reason);
  }

  // 3. Fallback only when the RPC failed: backend /check-admin.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);
  try {
    // Reuse the token we already have instead of fetching it again.
    token ??= await user.getIdToken();
    const response = await fetch(`${API_BASE_URL}/check-admin`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      credentials: "include",
      signal: controller.signal,
    });
    if (response.ok) {
      const result = await response.json();
      return { value: result?.isAdmin === true, definitive: true };
    }
  } catch (err) {
    console.warn("Backend /check-admin check failed:", err);
  } finally {
    clearTimeout(timeoutId); // always cleared, even when fetch throws
  }

  return { value: false, definitive: false };
}
