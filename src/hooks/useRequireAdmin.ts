import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "../firebase";
import { verifyIsAdmin } from "../utils/admin";

/**
 * Guards an admin page: `isAdmin` is null while checking, then true, or the user is sent home.
 *
 * Waits for Firebase to restore the session first. (Checking `auth.currentUser` on mount
 * sees `null` after a hard refresh and used to bounce real admins to "/".) Only the newest
 * check may update state, so a slow earlier answer can never overwrite a later one.
 */
export function useRequireAdmin(redirectTo = "/"): { isAdmin: boolean | null; user: User | null } {
  const navigate = useNavigate();
  const [state, setState] = useState<{ isAdmin: boolean | null; user: User | null }>({
    isAdmin: null,
    user: null,
  });

  useEffect(() => {
    let active = true;
    let seq = 0;
    let unsubscribe: (() => void) | undefined;

    auth.authStateReady().then(() => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(auth, async (user) => {
        const mine = ++seq;
        const ok = await verifyIsAdmin(user);
        if (!active || mine !== seq) return;
        setState({ isAdmin: ok, user });
        if (!ok) navigate(redirectTo, { replace: true });
      });
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [navigate, redirectTo]);

  return state;
}
