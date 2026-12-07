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

/**
 * Verifies admin status strictly against Supabase `public.is_admin_email` RPC
 * and the backend `/api/check-admin` endpoint. Never trusts stale localStorage.
 */
export async function verifyIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.email) {
    localStorage.removeItem("isAdmin");
    return false;
  }

  const cleanEmail = user.email.trim().toLowerCase();

  // 1. Check Firebase custom claims
  try {
    const idTokenResult = await user.getIdTokenResult();
    if (idTokenResult.claims?.admin === true) {
      localStorage.setItem("isAdmin", "true");
      return true;
    }
  } catch (err) {
    console.warn("Could not inspect Firebase custom claims:", err);
  }

  // 2. Check Supabase SECURITY DEFINER RPC `public.is_admin_email`
  try {
    const { data, error } = await supabase.rpc("is_admin_email", {
      check_email: cleanEmail,
    });

    if (!error && typeof data === "boolean") {
      if (data) {
        localStorage.setItem("isAdmin", "true");
      } else {
        localStorage.removeItem("isAdmin");
      }
      return data;
    }
  } catch (err) {
    console.warn("Supabase is_admin_email RPC check failed:", err);
  }

  // 3. Fallback: Query backend /api/check-admin
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const token = await user.getIdToken();

    const response = await fetch(`${API_BASE_URL}/check-admin`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const result = await response.json();
      const verified = result?.isAdmin === true;
      if (verified) {
        localStorage.setItem("isAdmin", "true");
      } else {
        localStorage.removeItem("isAdmin");
      }
      return verified;
    }
  } catch (err) {
    console.warn("Backend /check-admin check failed:", err);
  }

  localStorage.removeItem("isAdmin");
  return false;
}