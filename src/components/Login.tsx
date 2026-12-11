import { useState, useEffect } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  User,
} from "firebase/auth";
import { ShieldCheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { auth } from "../firebase";
import SignIn from "./GoogleSignUp";
import { API_BASE_URL, DEFAULT_PARTNER_TAG } from "../config/api";
import { isEmailAdmin } from "../utils/admin";
import { metaEvents } from "../utils/tracking";

export default function LogIn({ onClose }: { onClose: () => void }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handlePostAuth = async (user: User) => {
    const userEmail = user.email || "";
    localStorage.setItem("email", userEmail);

    if (isEmailAdmin(userEmail)) {
      localStorage.setItem("isAdmin", "true");
    }

    if (!localStorage.getItem("trackingId")) {
      localStorage.setItem("trackingId", DEFAULT_PARTNER_TAG);
    }

    // Try synchronizing with backend (with timeout protection)
    try {
      const token = await user.getIdToken();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const response = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
        credentials: "include",
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data.trackingId) localStorage.setItem("trackingId", data.trackingId);
        if (data.email) localStorage.setItem("email", data.email);
        if (data.isAdmin || isEmailAdmin(data.email)) {
          localStorage.setItem("isAdmin", "true");
        }
      }
    } catch (err) {
      console.warn("Backend server sync offline or delayed:", err);
    }

    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Please fill in both email and password.");
      setIsLoggingIn(false);
      return;
    }

    try {
      let user: User | null = null;

      if (isSignUp) {
        // Create new account
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );
        user = userCredential.user;
        setSuccessMsg("Account created successfully!");
        metaEvents.completeRegistration(
          { content_name: "Email Registration", status: true },
          { email: cleanEmail }
        );
      } else {
        // Sign in existing user
        const userCredential = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );
        user = userCredential.user;
      }

      if (user) {
        await handlePostAuth(user);
      }
    } catch (err: unknown) {
      const authErr = err as { code?: string; message?: string };
      console.error("Auth error:", authErr);

      switch (authErr?.code) {
        case "auth/user-not-found":
          setError("No account found with this email. Switch to 'Create Account' below.");
          break;
        case "auth/wrong-password":
        case "auth/invalid-credential":
          setError("Incorrect password or email. If you are a new user, click 'Create Account'.");
          break;
        case "auth/email-already-in-use":
          setError("This email already has an account. Please switch to 'Sign In'.");
          break;
        case "auth/weak-password":
          setError("Password is too weak. Please use at least 6 characters.");
          break;
        case "auth/invalid-email":
          setError("Please enter a valid email address.");
          break;
        case "auth/too-many-requests":
          setError("Too many attempts. Please wait a moment and try again.");
          break;
        default:
          setError("Authentication could not be completed. Please try again.");
          break;
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div
      className={`
        relative w-full max-w-sm mx-auto rounded-xl bg-surface text-ink shadow-xl border border-border
        p-5 sm:p-7 font-sans max-h-[92vh] overflow-y-auto touch-scroll
        transition-all duration-300
        ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}
      `}
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 p-1.5 text-ink-muted hover:text-ink rounded-full hover:bg-surface-sunken transition"
        aria-label="Close modal"
      >
        <XMarkIcon className="w-5 h-5" />
      </button>

      {/* Header */}
      <div className="mb-4 text-center">
        <div className="w-11 h-11 bg-brand-tint text-action rounded-xl flex items-center justify-center mx-auto mb-2 shadow-xs">
          <ShieldCheckIcon className="w-6 h-6" />
        </div>
        <h2 className="text-h2 text-ink">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h2>
        <p className="text-caption text-ink-muted mt-1">
          {isSignUp
            ? "Sign up to track price drops, save deals, and manage alerts."
            : "Sign in to save deals and manage your price alerts."}
        </p>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex bg-surface-sunken p-1 rounded-lg border border-border-control mb-4 text-caption font-semibold">
        <button
          type="button"
          onClick={() => {
            setIsSignUp(false);
            setError(null);
          }}
          className={`flex-1 min-h-[36px] py-1.5 rounded-md transition ${
            !isSignUp
              ? "bg-surface text-ink shadow-xs"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setIsSignUp(true);
            setError(null);
          }}
          className={`flex-1 min-h-[36px] py-1.5 rounded-md transition ${
            isSignUp
              ? "bg-surface text-ink shadow-xs"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Create account
        </button>
      </div>

      {/* Status Alerts */}
      {error && (
        <div role="alert" className="mb-3 text-caption text-danger bg-danger-bg border border-danger/25 px-3 py-2 rounded-lg font-medium">
          {error}
        </div>
      )}

      {successMsg && (
        <div role="status" className="mb-3 text-caption text-success bg-success-bg border border-success/25 px-3 py-2 rounded-lg font-medium">
          {successMsg}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5 flex flex-col">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="email"
            className="block text-label text-ink"
          >
            Email address
          </label>
          <input
            type="email"
            id="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="px-3 min-h-[44px] border border-border-control bg-surface block w-full rounded-lg text-body text-ink placeholder-ink-subtle shadow-xs outline-none"
            placeholder="you@example.com"
          />
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-label text-ink"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-caption text-link hover:underline font-medium"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="px-3 min-h-[44px] border border-border-control bg-surface block w-full rounded-lg text-body text-ink placeholder-ink-subtle shadow-xs outline-none"
              placeholder="At least 6 characters"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoggingIn}
          className="yn-btn yn-btn--action w-full"
        >
          {isLoggingIn
            ? isSignUp
              ? "Creating account..."
              : "Signing in..."
            : isSignUp
            ? "Create account"
            : "Sign in"}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center space-x-2 my-3">
        <div className="flex-grow border-t border-border"></div>
        <span className="text-caption text-ink-subtle font-medium">Or</span>
        <div className="flex-grow border-t border-border"></div>
      </div>

      {/* Google Sign In */}
      <div className="mb-2">
        <SignIn onClose={onClose} />
      </div>
    </div>
  );
}
