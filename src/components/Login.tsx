import { useState } from "react";
import type { FormEvent } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
} from "firebase/auth";
import type { User } from "firebase/auth";
import { XMarkIcon, EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { auth } from "../firebase";
import SignIn from "./GoogleSignUp";
import { BrandMark } from "./BrandLogo";
import { API_BASE_URL } from "../config/api";
import { metaEvents } from "../utils/tracking";
import { setPendingConsent, clearPendingConsent } from "../utils/consentPrompt";
import ConsentChecks from "./ConsentChecks";

const AUTH_ERRORS: Record<string, string> = {
  "auth/user-not-found": "No account with this email. Switch to “Create account”.",
  "auth/wrong-password": "That email and password don’t match.",
  "auth/invalid-credential": "That email and password don’t match.",
  "auth/email-already-in-use": "This email already has an account. Switch to “Sign in”.",
  "auth/weak-password": "Use at least 6 characters for your password.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
};

/** Sync the session with the backend; never blocks sign-in if the backend is slow or down. */
async function syncWithBackend(user: User) {
  localStorage.setItem("email", user.email || "");
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: await user.getIdToken() }),
      credentials: "include",
      signal: controller.signal,
    });
    if (response.ok) {
      const data = await response.json();
      // The user's tracking ID comes from /api/tracking-id (TopBar's auth listener), not from here.
      if (data.email) localStorage.setItem("email", data.email);
    }
  } catch (err) {
    console.warn("Backend session sync skipped:", err);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Sign-in / create-account card. Render it inside a dialog
 * (the app-wide one in UIContext does this for you).
 */
export default function LogIn({ onClose }: { onClose: () => void }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  // DPDP: separate, unbundled choices; only the age/notice one is required.
  const [ageOk, setAgeOk] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [triedSignUp, setTriedSignUp] = useState(false);

  const switchMode = (signUp: boolean) => {
    setIsSignUp(signUp);
    setError(null);
    setNotice(null);
    setTriedSignUp(false);
    clearPendingConsent();
  };

  /** On the sign-up tab, blocks until the 18+ box is ticked, then parks the choice for ConsentGate. */
  const confirmSignUpConsent = (): boolean => {
    if (!isSignUp) return true;
    if (!ageOk) {
      setTriedSignUp(true);
      setError("Please confirm you are 18 or older and agree to the Privacy notice.");
      return false;
    }
    setPendingConsent(marketing);
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (!confirmSignUpConsent()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { user } = isSignUp
        ? await createUserWithEmailAndPassword(auth, cleanEmail, password)
        : await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (isSignUp) {
        metaEvents.completeRegistration({ content_name: "Email Registration", status: true }, { email: cleanEmail });
        // Profile and account data are tied to a verified email on the server.
        // Sending fails rarely (quota); the account itself is still created.
        sendEmailVerification(user).catch((e) => console.warn("Verification email not sent:", e));
      }
      await syncWithBackend(user);
      onClose();
    } catch (err) {
      clearPendingConsent();
      const code = (err as { code?: string }).code ?? "";
      setError(AUTH_ERRORS[code] ?? "Sign-in couldn’t be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Enter your email above, then tap “Forgot password?” again.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setError(null);
      setNotice(`If an account exists for ${cleanEmail}, a reset link is on its way.`);
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setError(AUTH_ERRORS[code] ?? "Couldn’t send a reset email. Please try again.");
    }
  };

  const inputClass =
    "block h-11 w-full rounded-xl border border-ink-200 bg-white px-3.5 text-sm text-ink-900 shadow-2xs outline-none transition placeholder:text-ink-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/15";

  return (
    <div className="relative mx-auto max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-3xl border border-ink-100 bg-white p-6 font-poppins shadow-2xl sm:p-7">
      <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-1.5 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700" aria-label="Close">
        <XMarkIcon className="h-5 w-5" />
      </button>

      <div className="mb-5 text-center">
        <BrandMark className="mx-auto mb-3 h-12 w-12" />
        <h2 id="login-title" className="text-xl sm:text-2xl font-extrabold tracking-tight text-ink-950">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h2>
        <p className="mt-1 text-sm text-ink-500">
          {isSignUp ? "Save products and get price-drop alerts." : "Sign in to see your saved products and alerts."}
        </p>
      </div>

      <div className="mb-5 flex rounded-xl bg-ink-100 p-1 text-sm font-semibold" role="tablist">
        {[false, true].map((signUp) => (
          <button
            key={String(signUp)}
            type="button"
            role="tab"
            aria-selected={isSignUp === signUp}
            onClick={() => switchMode(signUp)}
            className={`flex-1 rounded-lg py-1.5 transition ${isSignUp === signUp ? "bg-white text-ink-900 shadow-xs" : "text-ink-500 hover:text-ink-900"}`}
          >
            {signUp ? "Create account" : "Sign in"}
          </button>
        ))}
      </div>

      {isSignUp && (
        <div className="mb-4 rounded-2xl border border-ink-100 bg-ink-50/60 p-3.5">
          <ConsentChecks
            idPrefix="signup"
            age={ageOk}
            marketing={marketing}
            onAge={(v) => {
              setAgeOk(v);
              if (v && triedSignUp) setError(null);
            }}
            onMarketing={setMarketing}
            showAgeError={triedSignUp}
          />
        </div>
      )}

      <SignIn onClose={onClose} beforeSignIn={confirmSignUpConsent} />

      <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-ink-400">
        <span className="h-px flex-1 bg-ink-100" />
        or with email
        <span className="h-px flex-1 bg-ink-100" />
      </div>

      <div aria-live="polite">
        {error && <p className="mb-3 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        {notice && <p className="mb-3 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{notice}</p>}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1 block text-xs font-semibold text-ink-700">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={inputClass}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="login-password" className="block text-xs font-semibold text-ink-700">
              Password
            </label>
            {!isSignUp && (
              <button type="button" onClick={handleReset} className="text-[11px] font-semibold text-brand-700 hover:underline">
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className={`${inputClass} pr-11`}
              placeholder={isSignUp ? "At least 6 characters" : "Your password"}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-400 hover:text-ink-700"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-brand-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (isSignUp ? "Creating account…" : "Signing in…") : isSignUp ? "Create account" : "Sign in"}
        </button>
      </form>

      {!isSignUp && (
        <p className="mt-4 text-center text-[11px] leading-relaxed text-ink-400">
          New to Yearnit? Accounts are for people 18 and older. Read our{" "}
          <a href="/privacy-policy" className="underline hover:text-ink-700">Privacy notice</a>.
        </p>
      )}
    </div>
  );
}
