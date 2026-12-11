import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "../firebase";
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
  BookOpenIcon,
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
const SUB_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Buyer Guides", href: "/guides", highlight: true, external: true },
  { label: "How We Test", href: "/how-we-test" },
  { label: "Authors", href: "/authors" },
  { label: "About", href: "/about" },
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

function useAuthState() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storedEmail, setStoredEmail] = useState<string | null>(readStoredEmail);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let latestUid: string | null = null;
    return onAuthStateChanged(auth, async (currentUser) => {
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
}

function SearchBar({ value, onChange, category, onCategoryChange, onSubmit, isSearching, showCategory }: SearchBarProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="relative flex w-full items-center overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-white/10 transition focus-within:ring-4 focus-within:ring-brand-400/40"
    >
      {showCategory && (
        <div className="relative hidden flex-shrink-0 border-r border-ink-100 md:block">
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Search in category"
            className="h-11 cursor-pointer appearance-none bg-ink-50 pl-3.5 pr-8 text-xs font-semibold text-ink-700 outline-none transition hover:bg-ink-100"
          >
            {SEARCHABLE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id === "all" ? "All categories" : c.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
        </div>
      )}

      <div className="relative flex min-w-0 flex-1 items-center">
        <MagnifyingGlassIcon className="pointer-events-none ml-3.5 h-4 w-4 flex-shrink-0 text-ink-400" />
        <input
          type="search"
          enterKeyHint="search"
          placeholder="Search products, brands, reviews…"
          aria-label="Search products"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full bg-transparent px-2.5 text-sm font-medium text-ink-900 outline-none placeholder:text-ink-400 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="mr-1 flex-shrink-0 rounded-full p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-600"
            aria-label="Clear search"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <button
        type="submit"
        disabled={isSearching || !value.trim()}
        className="m-1 flex h-9 flex-shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white transition hover:bg-brand-500 active:scale-95 disabled:bg-ink-200 disabled:text-ink-500"
        aria-label="Search"
      >
        {isSearching ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : (
          <>
            <MagnifyingGlassIcon className="h-4 w-4 stroke-[2.4] sm:hidden" />
            <span className="hidden sm:inline">Search</span>
          </>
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

  const handleLogout = useCallback(async () => {
    try {
      await Promise.allSettled([
        signOut(auth),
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
      navigate(path, { state: { results: await response.json() } });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      console.warn("Backend search fallback:", error);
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
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-ink-950/95 font-poppins text-white backdrop-blur-md supports-[backdrop-filter]:bg-ink-950/85">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-900"
        >
          Skip to content
        </a>

        <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-4 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:gap-8 lg:px-8">
          <div className="flex flex-shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="-ml-2 rounded-xl p-2 text-ink-300 transition hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
            <BrandLogo />
          </div>

          <div className="hidden min-w-0 flex-1 justify-center sm:flex">
            <div className="w-full max-w-2xl">
              <SearchBar {...searchProps} showCategory />
            </div>
          </div>

          <div className="ml-auto flex flex-shrink-0 items-center gap-1.5 sm:ml-0 sm:gap-2.5">
            {isAdmin && (
              <button
                onClick={() => go("/admin/dashboard")}
                className="hidden items-center gap-1.5 rounded-xl border border-brand-400/30 bg-brand-500/15 px-3 py-2 text-xs font-bold text-brand-100 transition hover:bg-brand-500/25 lg:inline-flex"
              >
                <ShieldCheckIcon className="h-4 w-4 text-amber-300" />
                Admin
              </button>
            )}

            <button
              onClick={openWishlist}
              className="relative rounded-xl p-2.5 text-ink-200 transition hover:bg-white/10 hover:text-white"
              aria-label={`Saved deals, ${wishlistCount} ${wishlistCount === 1 ? "item" : "items"}`}
              title="Saved deals"
            >
              <HeartIcon className="h-6 w-6" />
              {wishlistCount > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-amber-400 px-1 text-[10px] font-black text-ink-950 ring-2 ring-ink-950">
                  {wishlistCount}
                </span>
              )}
            </button>

            {isLoggedIn ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-1 text-left transition hover:bg-white/10 sm:py-1 sm:pl-1 sm:pr-2.5"
                  aria-label="Account menu"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                >
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-8 w-8 flex-shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-xs font-black text-white">
                      {avatarInitial}
                    </span>
                  )}
                  <span className="hidden min-w-0 leading-tight md:block">
                    <span className="block max-w-[110px] truncate text-[10px] text-ink-300">Hi, {userDisplayName}</span>
                    <span className="flex items-center gap-1 text-xs font-bold text-white">
                      Account <ChevronDownIcon className="h-3 w-3 text-ink-300" />
                    </span>
                  </span>
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] origin-top-right animate-scale-in overflow-hidden rounded-2xl border border-ink-100 bg-white py-1.5 text-ink-800 shadow-2xl"
                  >
                    <div className="border-b border-ink-100 px-4 pb-3 pt-2">
                      <p className="text-[11px] text-ink-400">Signed in as</p>
                      <p className="truncate text-sm font-bold text-ink-900">{email}</p>
                    </div>
                    <MenuItem icon={<UserCircleIcon className="h-4 w-4 text-brand-600" />} label="Profile & settings" onClick={() => go("/profile")} />
                    <MenuItem
                      icon={<HeartIcon className="h-4 w-4 text-rose-500" />}
                      label={`Saved deals (${wishlistCount})`}
                      onClick={() => {
                        setUserMenuOpen(false);
                        openWishlist();
                      }}
                    />
                    {isAdmin && (
                      <>
                        <div className="my-1 border-t border-ink-100" />
                        <MenuItem icon={<PlusCircleIcon className="h-4 w-4 text-brand-600" />} label="Add & manage products" onClick={() => go("/admin/products")} />
                        <MenuItem icon={<ShieldCheckIcon className="h-4 w-4 text-brand-600" />} label="Admin dashboard" onClick={() => go("/admin/dashboard")} />
                      </>
                    )}
                    <div className="my-1 border-t border-ink-100" />
                    <MenuItem icon={<ArrowRightOnRectangleIcon className="h-4 w-4" />} label="Sign out" className="text-red-600 hover:bg-red-50" onClick={handleLogout} />
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={openLogin}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-ink-950 shadow-xs transition hover:bg-ink-100 active:scale-95"
              >
                <UserCircleIcon className="h-4 w-4 stroke-2" />
                Sign in
              </button>
            )}
          </div>
        </div>

        <div className="px-4 pb-3 sm:hidden">
          <SearchBar {...searchProps} showCategory={false} />
        </div>

        <nav aria-label="Site sections" className="border-t border-white/[0.06] bg-ink-900/60 text-xs font-medium text-ink-200">
          <div className="mx-auto flex w-full max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 scrollbar-none touch-scroll sm:px-6 lg:px-8">
            {SUB_NAV_LINKS.map((item) => {
              const base = "flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 transition";
              if (item.external) {
                return (
                  <a key={item.href} href={item.href} className={`${base} font-bold text-amber-300 hover:bg-amber-400/10`}>
                    <BookOpenIcon className="h-3.5 w-3.5" />
                    {item.label}
                  </a>
                );
              }
              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.href === "/"}
                  className={({ isActive }) => `${base} ${isActive ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"}`}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        </nav>
      </header>

      {mobileMenuOpen && (
        <Modal onClose={closeMobileMenu} placement="left" labelledBy="mobile-menu-title" className="w-[85%] max-w-xs lg:hidden">
          <aside className="flex h-full flex-col bg-white font-poppins text-ink-900 shadow-2xl">
            <div className="bg-ink-950 px-4 pb-4 pt-4 text-white">
              <div className="flex items-center justify-between gap-3">
                <BrandLogo size="sm" onClick={closeMobileMenu} />
                <button onClick={closeMobileMenu} className="rounded-lg p-1.5 text-ink-300 transition hover:bg-white/10 hover:text-white" aria-label="Close menu">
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
                    <a key={l.href} href={l.href} className="block rounded-xl px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                      {l.label}
                    </a>
                  ) : (
                    <Link key={l.href} to={l.href} onClick={closeMobileMenu} className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50">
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
                    {wishlistCount > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{wishlistCount}</span>}
                  </span>
                </DrawerItem>
                {isLoggedIn && <DrawerItem onClick={() => go("/profile")}>Profile & settings</DrawerItem>}
                {isAdmin && <DrawerItem onClick={() => go("/admin/dashboard")}>Admin console</DrawerItem>}
              </DrawerSection>
            </div>

            <div className="border-t border-ink-100 bg-ink-50 p-4 pb-safe">
              {isLoggedIn ? (
                <button onClick={handleLogout} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100">
                  <ArrowRightOnRectangleIcon className="h-4 w-4" /> Sign out
                </button>
              ) : (
                <button
                  onClick={() => {
                    closeMobileMenu();
                    openLogin();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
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

function MenuItem({ icon, label, onClick, className = "hover:bg-ink-50" }: { icon: ReactNode; label: string; onClick: () => void; className?: string }) {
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
      <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-ink-400">{title}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function DrawerItem({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-ink-700 transition hover:bg-brand-50 hover:text-brand-700">
      {children}
    </button>
  );
}
