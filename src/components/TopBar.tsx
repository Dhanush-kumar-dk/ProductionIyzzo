import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import type { User } from "firebase/auth";
import { API_BASE_URL } from "../config/api";
import { getActiveTrackingId } from "../utils/affiliate";
import { verifyIsAdmin } from "../utils/admin";
import { useSavedDeals } from "../hooks/useWishlist";
import { useUI } from "../context/UIContext";
import { CATEGORIES, SEARCHABLE_CATEGORIES, getCategory } from "../data/categories";
import BrandLogo from "./BrandLogo";
import Modal from "./ui/Modal";
import { ShieldCheckIcon, PlusCircleIcon } from "@heroicons/react/24/solid";
import {
  MagnifyingGlassIcon,
  UserCircleIcon,
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  HeartIcon,
} from "@heroicons/react/24/outline";

interface TopBarProps {
  /** Optional: pages that still manage their own login modal can pass it. Defaults to the app-wide dialog. */
  openLogIn?: () => void;
  /** Optional: defaults to the app-wide saved-deals drawer. */
  onOpenWishlist?: () => void;
  /** Home page passes this to filter the grid in place; elsewhere we navigate home with ?category= */
  onCategorySelect?: (categoryId: string) => void;
}

// /guides is served outside the SPA, so it needs a full page load (<a>).
// `inline` links also sit in the header bar on wide screens; the drawer lists all of them.
const SUB_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Buyer guides", href: "/guides", highlight: true, external: true, inline: true },
  { label: "How we test", href: "/how-we-test", inline: true },
  { label: "Authors", href: "/authors", inline: true },
  { label: "About", href: "/about", inline: true },
  { label: "Disclosure", href: "/affiliate-disclosure" },
  { label: "Contact", href: "/contact" },
];

// Only the keys this component owns. Never localStorage.clear(): it would
// also wipe the saved wishlist and the affiliate tracking id.
const AUTH_STORAGE_KEYS = ["email", "isAdmin"];

const readStoredEmail = () => {
  try {
    return localStorage.getItem("email");
  } catch {
    return null;
  }
};

/* ───────────────────────── Auth state ───────────────────────── */

// Firebase Auth (~100 KB gzip) is loaded on demand so it never blocks the first paint.
// Until it answers, the cached email below keeps the header from flashing "Sign in".
const loadAuth = () =>
  Promise.all([import("../firebase"), import("firebase/auth")]).then(([fb, fa]) => ({
    auth: fb.auth,
    onAuthStateChanged: fa.onAuthStateChanged,
    signOut: fa.signOut,
  }));

function useAuthState() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storedEmail, setStoredEmail] = useState<string | null>(readStoredEmail);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let latestUid: string | null = null;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const subscribe = () =>
      loadAuth()
        .then(({ auth, onAuthStateChanged }) => {
          if (cancelled) return;
          unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      latestUid = currentUser?.uid ?? null;

      if (!currentUser) {
        AUTH_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
        setStoredEmail(null);
        setIsAdmin(false);
        return;
      }

      const email = currentUser.email ?? "";
      localStorage.setItem("email", email);
      setStoredEmail(email);
      setIsAdmin(false);

      try {
        const verified = await verifyIsAdmin(currentUser);
        if (latestUid === currentUser.uid) setIsAdmin(verified);
      } catch (err) {
        console.error("Admin verification failed:", err);
      }
          });
        })
        .catch((err) => {
          // Offline or chunk failed: fall back to the signed-out header instead of hanging.
          console.error("Could not load sign-in:", err);
          if (!cancelled) setAuthReady(true);
        });

    // Signed-in visitors need auth right away (account menu); everyone else after the page settles.
    const hasIdle = typeof window.requestIdleCallback === "function";
    let idleHandle: number | undefined;
    if (readStoredEmail()) subscribe();
    else if (hasIdle) idleHandle = window.requestIdleCallback(() => subscribe(), { timeout: 3000 });
    else idleHandle = window.setTimeout(subscribe, 1500);

    return () => {
      cancelled = true;
      unsubscribe?.();
      if (idleHandle !== undefined) {
        if (hasIdle) window.cancelIdleCallback(idleHandle);
        else clearTimeout(idleHandle);
      }
    };
  }, []);

  const email = user?.email ?? storedEmail;
  // Before Firebase answers, trust the cached email so the header doesn't flash "Sign in".
  const isLoggedIn = authReady ? !!user : !!storedEmail;
  return { user, email, isLoggedIn, isAdmin: isLoggedIn && isAdmin };
}

/* ───────────────────────── Search bar ───────────────────────── */

interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  category: string;
  onCategoryChange: (c: string) => void;
  onSubmit: () => void;
  isSearching: boolean;
  showCategory: boolean;
  autoFocus?: boolean;
}

function SearchBar({ value, onChange, category, onCategoryChange, onSubmit, isSearching, showCategory, autoFocus }: SearchBarProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="relative flex h-11 w-full items-center overflow-hidden rounded-full border border-yn-line bg-yn-sunken pr-1 transition focus-within:border-yn-action focus-within:bg-white focus-within:ring-2 focus-within:ring-yn-action/20"
    >
      {showCategory && (
        <div className="relative hidden h-full flex-shrink-0 border-r border-yn-line lg:block">
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Search in category"
            className="h-full cursor-pointer appearance-none bg-transparent pl-4 pr-8 text-[13px] font-semibold text-yn-ink outline-none transition hover:bg-yn-line"
          >
            {SEARCHABLE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id === "all" ? "All categories" : c.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-yn-muted" />
        </div>
      )}

      <div className="relative flex h-full min-w-0 flex-1 items-center">
        <input
          type="search"
          enterKeyHint="search"
          autoFocus={autoFocus}
          placeholder="Search earbuds, phones, laptops…"
          aria-label="Search products"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-full w-full bg-transparent px-4 text-sm text-yn-ink outline-none placeholder:text-yn-subtle [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="mr-1 grid h-9 w-9 flex-shrink-0 place-items-center rounded-full text-yn-muted transition hover:bg-yn-sunken hover:text-yn-ink"
            aria-label="Clear search"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <button
        type="submit"
        disabled={isSearching}
        className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-yn-action text-white transition hover:bg-yn-action-hover"
        aria-label="Search"
      >
        {isSearching ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : (
          <MagnifyingGlassIcon className="h-4 w-4 stroke-[2.4]" />
        )}
      </button>
    </form>
  );
}

/* ───────────────────────── TopBar ───────────────────────── */

export default function TopBar({ openLogIn, onOpenWishlist, onCategorySelect }: TopBarProps) {
  const navigate = useNavigate();
  const ui = useUI();
  const openLogin = openLogIn ?? ui.openLogin;
  const openWishlist = onOpenWishlist ?? ui.openWishlist;

  const { user, email, isLoggedIn, isAdmin } = useAuthState();
  const wishlistCount = useSavedDeals().length;

  const [searchTerm, setSearchTerm] = useState("");
  const [searchCategory, setSearchCategory] = useState("all");
  const [isSearching, setIsSearching] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  /* User dropdown: outside click / Escape closes it */
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setUserMenuOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  useEffect(() => () => searchAbortRef.current?.abort(), []);

  /* "/" opens search from anywhere, unless the user is already typing in a field */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      e.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const handleLogout = useCallback(async () => {
    try {
      await Promise.allSettled([
        loadAuth().then(({ auth, signOut }) => signOut(auth)),
        fetch(`${API_BASE_URL}/logout`, { method: "POST", credentials: "include" }),
      ]);
    } finally {
      AUTH_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
      window.location.reload();
    }
  }, []);

  const handleSearch = useCallback(async () => {
    const keyword = searchTerm.trim();
    if (!keyword) return;

    searchAbortRef.current?.abort(); // a slow earlier response must not win
    const controller = new AbortController();
    searchAbortRef.current = controller;

    const path = `/search/${encodeURIComponent(keyword)}`;
    setIsSearching(true);
    try {
      const response = await fetch(`${API_BASE_URL}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword,
          searchIndex: getCategory(searchCategory)?.searchIndex ?? "All",
          partnerTag: getActiveTrackingId(),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Search failed: ${response.status}`);
      setSearchOpen(false);
      navigate(path, { state: { results: await response.json() } });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      console.warn("Backend search fallback:", error);
      setSearchOpen(false);
      navigate(path);
    } finally {
      if (searchAbortRef.current === controller) setIsSearching(false);
    }
  }, [searchTerm, searchCategory, navigate]);

  const selectCategory = useCallback(
    (categoryId: string) => {
      if (onCategorySelect) {
        onCategorySelect(categoryId);
        document.getElementById("featured-catalog")?.scrollIntoView({ behavior: "smooth" });
      } else {
        // Not on the home page: go there with the filter in the URL.
        navigate(categoryId === "all" ? "/#featured-catalog" : `/?category=${categoryId}#featured-catalog`);
      }
    },
    [onCategorySelect, navigate]
  );

  const closeMobileMenu = () => setMobileMenuOpen(false);
  const go = (path: string) => {
    setUserMenuOpen(false);
    closeMobileMenu();
    navigate(path);
  };

  const userDisplayName = user?.displayName?.split(" ")[0] || email?.split("@")[0] || "Member";
  const avatarInitial = (email || "U").charAt(0).toUpperCase();

  const searchProps = {
    value: searchTerm,
    onChange: setSearchTerm,
    category: searchCategory,
    onCategoryChange: setSearchCategory,
    onSubmit: handleSearch,
    isSearching,
  };

  return (
    <>
      {/* Sticky header must be a direct child of the scrolling page, so no wrapper element. */}
      <header className="sticky top-0 z-40 w-full border-b border-yn-line bg-white/95 font-poppins text-yn-ink backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-yn-ink"
        >
          Skip to content
        </a>

        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
          {searchOpen ? (
            /* Search takes over the whole row; Escape or the close button returns to the nav */
            <div className="mx-auto flex w-full max-w-3xl items-center gap-2" onKeyDown={(e) => e.key === "Escape" && closeSearch()}>
              <div className="min-w-0 flex-1">
                <SearchBar {...searchProps} showCategory autoFocus />
              </div>
              <button
                type="button"
                onClick={closeSearch}
                className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-full text-yn-muted transition hover:bg-yn-sunken hover:text-yn-ink"
                aria-label="Close search"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <>
              <div className="flex min-w-0 flex-shrink-0 items-center gap-0.5">
                <button
                  onClick={() => setMobileMenuOpen(true)}
                  className="-ml-2 grid h-11 w-11 place-items-center rounded-full text-yn-ink transition hover:bg-yn-sunken lg:hidden"
                  aria-label="Open menu"
                  aria-expanded={mobileMenuOpen}
                >
                  <Bars3Icon className="h-6 w-6" />
                </button>
                <BrandLogo tone="dark" />
              </div>

              <nav aria-label="Site sections" className="ml-4 hidden items-center gap-1 lg:flex xl:ml-8">
                {SUB_NAV_LINKS.filter((l) => l.inline).map((item) => {
                  const base =
                    "relative whitespace-nowrap rounded-full px-3.5 py-2.5 text-sm font-semibold transition";
                  return item.external ? (
                    <a key={item.href} href={item.href} className={`${base} text-yn-ink hover:bg-yn-sunken`}>
                      {item.label}
                    </a>
                  ) : (
                    <NavLink
                      key={item.href}
                      to={item.href}
                      className={({ isActive }) =>
                        `${base} ${isActive ? "bg-yn-tint text-yn-action" : "text-yn-muted hover:bg-yn-sunken hover:text-yn-ink"}`
                      }
                    >
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>

              <div className="ml-auto flex flex-shrink-0 items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="group flex h-11 items-center gap-2 rounded-full text-yn-ink transition hover:bg-yn-sunken max-md:w-11 max-md:justify-center md:border md:border-yn-line md:bg-yn-sunken md:pl-3.5 md:pr-2 md:text-yn-subtle md:hover:border-yn-control"
                  aria-label="Open search"
                  aria-keyshortcuts="/"
                >
                  <MagnifyingGlassIcon className="h-5 w-5 md:h-4 md:w-4 md:stroke-2" />
                  <span className="hidden text-sm md:inline lg:hidden xl:inline">Search products</span>
                  <kbd className="hidden h-6 min-w-6 place-items-center rounded-md border border-yn-line bg-white px-1.5 font-poppins text-xs font-semibold text-yn-muted md:grid">
                    /
                  </kbd>
                </button>

                {isAdmin && (
                  <button
                    onClick={() => go("/admin/dashboard")}
                    className="hidden h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-yn-ink transition hover:bg-yn-sunken xl:inline-flex"
                  >
                    <ShieldCheckIcon className="h-4 w-4 text-yn-action" />
                    Admin
                  </button>
                )}

                <button
                  onClick={openWishlist}
                  className="relative grid h-11 w-11 place-items-center rounded-full text-yn-ink transition hover:bg-yn-sunken"
                  aria-label={`Saved deals, ${wishlistCount} ${wishlistCount === 1 ? "item" : "items"}`}
                  title="Saved deals"
                >
                  <HeartIcon className="h-5 w-5" />
                  {wishlistCount > 0 && (
                    <span className="absolute right-0.5 top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-yn-action px-1 text-xs font-bold text-white ring-2 ring-white">
                      {wishlistCount}
                    </span>
                  )}
                </button>

                {isLoggedIn ? (
                  <div className="relative" ref={menuRef}>
                    <button
                      onClick={() => setUserMenuOpen((prev) => !prev)}
                      className="flex h-11 items-center gap-1.5 rounded-full p-1.5 text-left transition hover:bg-yn-sunken sm:pr-2.5"
                      aria-label="Account menu"
                      aria-haspopup="menu"
                      aria-expanded={userMenuOpen}
                    >
                      {user?.photoURL ? (
                        <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-8 w-8 flex-shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-yn-action text-xs font-bold text-white">
                          {avatarInitial}
                        </span>
                      )}
                      <ChevronDownIcon className="hidden h-3.5 w-3.5 text-yn-muted sm:block" />
                    </button>

                    {userMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] origin-top-right animate-scale-in overflow-hidden rounded-2xl border border-yn-line bg-white py-1.5 text-yn-ink shadow-2xl"
                      >
                        <div className="border-b border-yn-line px-4 pb-3 pt-2">
                          <p className="text-xs text-yn-subtle">Hi, {userDisplayName}. Signed in as</p>
                          <p className="truncate text-sm font-bold text-yn-ink">{email}</p>
                        </div>
                        <MenuItem icon={<UserCircleIcon className="h-4 w-4 text-yn-action" />} label="Profile & settings" onClick={() => go("/profile")} />
                        <MenuItem
                          icon={<HeartIcon className="h-4 w-4 text-rose-600" />}
                          label={`Saved deals (${wishlistCount})`}
                          onClick={() => {
                            setUserMenuOpen(false);
                            openWishlist();
                          }}
                        />
                        {isAdmin && (
                          <>
                            <div className="my-1 border-t border-yn-line" />
                            <MenuItem icon={<PlusCircleIcon className="h-4 w-4 text-yn-action" />} label="Add & manage products" onClick={() => go("/admin/products")} />
                            <MenuItem icon={<ShieldCheckIcon className="h-4 w-4 text-yn-action" />} label="Admin dashboard" onClick={() => go("/admin/dashboard")} />
                          </>
                        )}
                        <div className="my-1 border-t border-yn-line" />
                        <MenuItem icon={<ArrowRightOnRectangleIcon className="h-4 w-4" />} label="Sign out" className="text-red-700 hover:bg-red-50" onClick={handleLogout} />
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={openLogin}
                    className="ml-1 inline-flex h-10 items-center whitespace-nowrap rounded-full bg-yn-action px-4 text-sm font-semibold text-white transition hover:bg-yn-action-hover active:scale-95 sm:h-11 sm:px-5"
                  >
                    Sign in
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {mobileMenuOpen && (
        <Modal onClose={closeMobileMenu} placement="left" labelledBy="mobile-menu-title" className="w-[85%] max-w-xs lg:hidden">
          <aside className="flex h-full flex-col bg-white font-poppins text-yn-ink shadow-2xl">
            <div className="bg-yn-inverse px-4 pb-4 pt-4 text-white">
              <div className="flex items-center justify-between gap-3">
                <BrandLogo size="sm" onClick={closeMobileMenu} />
                <button onClick={closeMobileMenu} className="grid h-11 w-11 place-items-center rounded-full text-yn-inv-muted transition hover:bg-white/10 hover:text-white" aria-label="Close menu">
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              <p id="mobile-menu-title" className="mt-3 truncate text-sm font-bold">
                {isLoggedIn ? `Hi, ${userDisplayName}` : "Welcome to Yearnit"}
              </p>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain p-4">
              <DrawerSection title="Browse categories">
                {CATEGORIES.map((c) => (
                  <DrawerItem
                    key={c.id}
                    onClick={() => {
                      closeMobileMenu();
                      selectCategory(c.id);
                    }}
                  >
                    {c.label}
                  </DrawerItem>
                ))}
              </DrawerSection>

              <DrawerSection title="Yearnit">
                {SUB_NAV_LINKS.filter((l) => l.href !== "/").map((l) =>
                  l.external ? (
                    <a key={l.href} href={l.href} className="block rounded-xl px-3 py-3 text-sm font-semibold text-yn-action hover:bg-yn-tint">
                      {l.label}
                    </a>
                  ) : (
                    <Link key={l.href} to={l.href} onClick={closeMobileMenu} className="block rounded-xl px-3 py-3 text-sm font-medium text-yn-ink hover:bg-yn-sunken">
                      {l.label}
                    </Link>
                  )
                )}
              </DrawerSection>

              <DrawerSection title="You">
                <DrawerItem
                  onClick={() => {
                    closeMobileMenu();
                    openWishlist();
                  }}
                >
                  <span className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <HeartIcon className="h-4 w-4 text-rose-500" /> Saved deals
                    </span>
                    {wishlistCount > 0 && <span className="rounded-full bg-yn-tint px-2 py-0.5 text-xs font-bold text-yn-action">{wishlistCount}</span>}
                  </span>
                </DrawerItem>
                {isLoggedIn && <DrawerItem onClick={() => go("/profile")}>Profile & settings</DrawerItem>}
                {isAdmin && <DrawerItem onClick={() => go("/admin/dashboard")}>Admin console</DrawerItem>}
              </DrawerSection>
            </div>

            <div className="border-t border-yn-line bg-yn-sunken p-4 pb-safe">
              {isLoggedIn ? (
                <button onClick={handleLogout} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-3 text-sm font-bold text-red-700 transition hover:bg-red-100">
                  <ArrowRightOnRectangleIcon className="h-4 w-4" /> Sign out
                </button>
              ) : (
                <button
                  onClick={() => {
                    closeMobileMenu();
                    openLogin();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-yn-action px-3 py-3 text-sm font-semibold text-white transition hover:bg-yn-action-hover"
                >
                  <UserCircleIcon className="h-4 w-4" /> Sign in
                </button>
              )}
            </div>
          </aside>
        </Modal>
      )}
    </>
  );
}

/* ───────────────────────── Small helpers ───────────────────────── */

function MenuItem({ icon, label, onClick, className = "hover:bg-yn-sunken" }: { icon: ReactNode; label: string; onClick: () => void; className?: string }) {
  return (
    <button role="menuitem" onClick={onClick} className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition ${className}`}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 px-3 text-xs font-bold uppercase tracking-wider text-yn-muted">{title}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function DrawerItem({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="block w-full rounded-xl px-3 py-3 text-left text-sm font-medium text-yn-ink transition hover:bg-yn-tint hover:text-yn-action">
      {children}
    </button>
  );
}
