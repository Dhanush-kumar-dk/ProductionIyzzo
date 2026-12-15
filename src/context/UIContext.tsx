import { createContext, lazy, Suspense, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import SavedDealsModal from "../components/SavedDealsModal";
import Modal from "../components/ui/Modal";
import ConsentPrompt from "../components/ConsentPrompt";

// The login form pulls in Firebase auth UI code; load it only when someone opens it.
const LogIn = lazy(() => import("../components/Login"));

interface UIContextValue {
  openLogin: () => void;
  openWishlist: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

/**
 * App-wide overlays (sign-in dialog, saved-deals drawer) live here once,
 * instead of every page keeping its own `openLogIn` state and modal markup.
 * Any component can open them with `useUI()`.
 */
export function UIProvider({ children }: { children: ReactNode }) {
  const [loginOpen, setLoginOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const openLogin = useCallback(() => {
    setWishlistOpen(false);
    setLoginOpen(true);
  }, []);
  const openWishlist = useCallback(() => {
    setLoginOpen(false);
    setWishlistOpen(true);
  }, []);

  const value = useMemo(() => ({ openLogin, openWishlist }), [openLogin, openWishlist]);

  return (
    <UIContext.Provider value={value}>
      {children}
      {loginOpen && (
        <Modal onClose={() => setLoginOpen(false)} labelledBy="login-title" className="w-full max-w-sm">
          <Suspense fallback={<div className="h-80 w-full rounded-3xl bg-white" />}>
            <LogIn onClose={() => setLoginOpen(false)} />
          </Suspense>
        </Modal>
      )}
      <SavedDealsModal isOpen={wishlistOpen} onClose={() => setWishlistOpen(false)} />
      <ConsentPrompt />
    </UIContext.Provider>
  );
}

const NOOP: UIContextValue = { openLogin: () => {}, openWishlist: () => {} };

export function useUI(): UIContextValue {
  return useContext(UIContext) ?? NOOP;
}
