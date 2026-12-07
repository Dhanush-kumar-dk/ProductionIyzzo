import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "../firebase";
import AdminButton from "./AdminButton";
import { API_BASE_URL } from "../config/api";
import { getActiveTrackingId } from "../utils/affiliate";
import { verifyIsAdmin, isEmailAdmin } from "../utils/admin";
import { getSavedDeals } from "../utils/wishlist";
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
  openLogIn: () => void;
  onOpenWishlist?: () => void;
  onCategorySelect?: (category: string) => void;
}

/* ───────────────────────── Constants ───────────────────────── */

// Single source of truth for categories (search dropdown + mobile drawer).
const CATEGORIES = [
  { value: "All", label: "All Categories", drawerLabel: "All Reviewed Products" },
  { value: "Audio", label: "Audio & Wearables" },
  { value: "Mobiles", label: "Mobiles & Tech" },
  { value: "Computers", label: "Computers & Tech" },
  { value: "Home", label: "Home & Kitchen" },
  { value: "Books", label: "Books & Mindset" },
  { value: "Health", label: "Health & Wellness" },
] as const;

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

const readStoredEmail = () => localStorage.getItem("email");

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

function SearchBar({
  value,
  onChange,
  category,
  onCategoryChange,
  onSubmit,
  isSearching,
  showCategory,
}: SearchBarProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault(); // a <form> handles Enter natively - no keydown handler needed
    onSubmit();
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="relative flex items-center w-full bg-white rounded-2xl shadow-sm border border-slate-200/90 focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-400/20 transition-all duration-200 overflow-hidden"
    >
      {showCategory && (
        <div className="relative border-r border-slate-200/80 hidden md:block flex-shrink-0">
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter search category"
            className="appearance-none bg-slate-50 hover:bg-slate-100/80 text-slate-700 text-xs font-semibold py-2.5 pl-3.5 pr-8 cursor-pointer outline-none transition"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      )}

      <div className="relative flex-1 flex items-center min-w-0">
        <input
          type="search"
          enterKeyHint="search"
          placeholder="Search products, brands, reviews..."
          aria-label="Search products"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full py-2.5 px-3.5 text-xs sm:text-sm text-slate-900 outline-none placeholder-slate-400 bg-transparent font-medium [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="p-1.5 text-slate-400 hover:text-slate-600 mr-1 flex-shrink-0 transition rounded-full hover:bg-slate-100"
            aria-label="Clear search text"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      <button
        type="submit"
        disabled={isSearching || !value.trim()}
        className="bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 active:scale-95 text-slate-950 px-4 sm:px-5 py-2.5 transition-all flex items-center justify-center disabled:opacity-50 flex-shrink-0 m-1 rounded-xl shadow-xs"
        aria-label="Search"
      >
        {isSearching ? (
          <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
        ) : (
          <MagnifyingGlassIcon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.4]" />
        )}
      </button>
    </form>
  );
}

/* ───────────────────────── Brand mark ───────────────────────── */

function BrandMark({ onClick, compact = false }: { onClick?: () => void; compact?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="Yearnit home"
      onClick={onClick}
      className="flex items-center gap-2 flex-shrink-0 no-underline group"
    >
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-gradient-to-br from-[#F25C05] to-[#FF8A00] text-white font-extrabold shadow-sm group-hover:scale-105 transition-transform ${compact ? "w-8 h-8 text-base" : "w-8 h-8 sm:w-9 sm:h-9 text-base sm:text-lg"
          }`}
      >
        Y
      </span>
      <span className={`text-white font-extrabold tracking-tight ${compact ? "text-lg" : "text-lg sm:text-xl"}`}>
        Yearnit
      </span>
    </Link>
  );
}

/* ───────────────────────── TopBar ───────────────────────── */

export default function TopBar({ openLogIn, onOpenWishlist, onCategorySelect }: TopBarProps) {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storedEmail, setStoredEmail] = useState<string | null>(readStoredEmail);
  const [isAdmin, setIsAdmin] = useState<boolean>(
    () => localStorage.getItem("isAdmin") === "true" || isEmailAdmin(readStoredEmail())
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isSearching, setIsSearching] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(() => getSavedDeals().length);

  const menuRef = useRef<HTMLDivElement>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  /* Auth state + admin verification (guards against stale async results) */
  useEffect(() => {
    let latestUid: string | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser: User | null) => {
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

      try {
        const verified = await verifyIsAdmin(currentUser);
        if (latestUid === currentUser.uid) {
          setIsAdmin(verified);
          localStorage.setItem("isAdmin", String(verified));
        }
      } catch (err) {
        console.error("Admin verification failed:", err);
        if (latestUid === currentUser.uid) setIsAdmin(false);
      }
    });

    return unsubscribe;
  }, []);

  /* Wishlist count - same tab (custom event) and other tabs (storage event) */
  useEffect(() => {
    const update = () => setWishlistCount(getSavedDeals().length);
    window.addEventListener("wishlistUpdated", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("wishlistUpdated", update);
      window.removeEventListener("storage", update);
    };
  }, []);

  /* User dropdown: listeners only while it is open; Escape closes it */
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  /* Mobile drawer: lock body scroll + close on Escape */
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileMenuOpen]);

  /* Cancel any in-flight search when the component unmounts */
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

    // Abort a previous search so a slow earlier response can't win.
    searchAbortRef.current?.abort();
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
          searchIndex: selectedCategory,
          partnerTag: getActiveTrackingId(),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Search failed: ${response.status}`);
      const data = await response.json();
      navigate(path, { state: { results: data } });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      console.warn("Backend search fallback:", error);
      navigate(path);
    } finally {
      if (searchAbortRef.current === controller) setIsSearching(false);
    }
  }, [searchTerm, selectedCategory, navigate]);

  const handleQuickCategoryClick = useCallback(
    (category: string) => {
      onCategorySelect?.(category === "All" ? "" : category);
      const catalogEl = document.getElementById("featured-catalog");
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: "smooth" });
      } else {
        // Not on the home page - go there so the category actually shows.
        navigate("/#featured-catalog");
      }
    },
    [onCategorySelect, navigate]
  );

  const closeMobileMenu = () => setMobileMenuOpen(false);

  /* Derived values */
  // Until Firebase answers, trust the stored email (avoids a "Sign In" flash);
  // afterwards trust only Firebase, so an expired session shows as signed out.
  const email = user?.email ?? storedEmail;
  const isLoggedIn = authReady ? !!user : !!storedEmail;
  const showAdmin = isLoggedIn && (isAdmin || isEmailAdmin(email));
  const userDisplayName =
    user?.displayName?.split(" ")[0] || email?.split("@")[0] || "Member";
  const avatarInitial = (email || "U").charAt(0).toUpperCase();

  const searchProps = {
    value: searchTerm,
    onChange: setSearchTerm,
    category: selectedCategory,
    onCategoryChange: setSelectedCategory,
    onSubmit: handleSearch,
    isSearching,
  };

  return (
    <>
      {/* ── 1. Main Header ── */}
      {/* No wrapper element: a sticky header must be a direct child of the scrolling page. */}
      <header className="font-poppins w-full bg-[#0F172A]/95 text-white shadow-lg sticky top-0 z-40 border-b border-white/[0.08] backdrop-blur-md">
        <div className="w-full px-3 sm:px-6 lg:px-12 py-2.5 sm:py-3 flex items-center gap-2 sm:gap-4 lg:gap-6">
          {/* Left: menu toggle + brand */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              <Bars3Icon className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <BrandMark />
          </div>

          {/* Center: search */}
          <div className="hidden sm:flex flex-1 min-w-0 justify-center">
            <div className="w-full max-w-3xl">
              <SearchBar {...searchProps} showCategory />
            </div>
          </div>

          {/* Right: wishlist, admin, account */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 ml-auto sm:ml-0">
            {onOpenWishlist && (
              <button
                onClick={onOpenWishlist}
                className="p-2 sm:p-2.5 rounded-xl text-slate-300 hover:text-amber-400 hover:bg-white/10 transition relative group border border-transparent hover:border-white/10"
                aria-label={`Saved deals (${wishlistCount})`}
                title="Saved Deals"
              >
                <HeartIcon className="w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:scale-110" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-amber-400 text-slate-950 rounded-full text-[10px] font-black flex items-center justify-center shadow-md animate-scale-in">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            <div className="hidden lg:block">
              <AdminButton />
            </div>

            {isLoggedIn ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] transition text-left"
                  aria-label="Account menu"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                >
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-amber-400 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 font-black flex items-center justify-center text-xs flex-shrink-0 shadow-xs">
                      {avatarInitial}
                    </div>
                  )}
                  <div className="hidden md:block leading-tight pr-0.5 min-w-0">
                    <span className="text-[10px] text-slate-400 block font-normal truncate max-w-[110px]">
                      Hello, {userDisplayName}
                    </span>
                    <span className="text-xs font-bold text-white flex items-center gap-1">
                      Account <ChevronDownIcon className="w-3 h-3 text-slate-400" />
                    </span>
                  </div>
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50 text-slate-800 animate-fade-in font-poppins"
                  >
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/80 rounded-t-xl">
                      <p className="text-[11px] text-slate-400 font-medium">Signed in as</p>
                      <p className="text-xs font-bold text-slate-900 truncate mt-0.5">{email}</p>
                    </div>

                    <div className="py-1">
                      <MenuItem
                        icon={<UserCircleIcon className="w-4 h-4 text-amber-500 flex-shrink-0" />}
                        label="My Profile & Settings"
                        className="text-slate-800 hover:bg-slate-50 font-bold"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigate("/profile");
                        }}
                      />
                      {onOpenWishlist && (
                        <MenuItem
                          icon={<HeartIcon className="w-4 h-4 text-rose-500 flex-shrink-0" />}
                          label={`Saved Wishlist (${wishlistCount})`}
                          className="text-slate-700 hover:bg-slate-50 font-semibold"
                          onClick={() => {
                            setUserMenuOpen(false);
                            onOpenWishlist();
                          }}
                        />
                      )}
                      {showAdmin && (
                        <>
                          <MenuItem
                            icon={<PlusCircleIcon className="w-4 h-4 text-amber-600 flex-shrink-0" />}
                            label="Add & Manage Products"
                            className="text-amber-700 hover:bg-amber-50 font-bold"
                            onClick={() => {
                              setUserMenuOpen(false);
                              navigate("/admin/products");
                            }}
                          />
                          <MenuItem
                            icon={<ShieldCheckIcon className="w-4 h-4 text-purple-600 flex-shrink-0" />}
                            label="Admin Dashboard"
                            className="text-purple-700 hover:bg-purple-50 font-bold"
                            onClick={() => {
                              setUserMenuOpen(false);
                              navigate("/admin/dashboard");
                            }}
                          />
                        </>
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <MenuItem
                        icon={<ArrowRightOnRectangleIcon className="w-4 h-4" />}
                        label="Sign Out"
                        className="py-2.5 text-red-600 hover:bg-red-50 font-semibold"
                        onClick={handleLogout}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={openLogIn}
                className="flex items-center gap-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 active:scale-95 text-slate-950 px-3.5 sm:px-4 py-2 rounded-xl font-bold text-xs shadow-md shadow-amber-500/20 hover:shadow-lg transition-all flex-shrink-0 whitespace-nowrap"
              >
                <UserCircleIcon className="w-4 h-4 stroke-[2.2]" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile search */}
        <div className="sm:hidden px-3 pb-3 pt-0">
          <SearchBar {...searchProps} showCategory={false} />
        </div>

        {/* ── 2. Sub-nav ── */}
        <nav aria-label="Site sections" className="bg-[#0B1120] text-xs text-slate-300 border-t border-white/[0.06] font-medium">
          <div className="w-full px-3 sm:px-6 lg:px-12 py-2 flex items-center gap-2 sm:gap-2.5 overflow-x-auto scrollbar-none touch-scroll">
            {SUB_NAV_LINKS.map((item) => {
              const className = item.highlight
                ? "flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F25C05]/20 text-[#FF8A00] hover:bg-[#F25C05]/30 border border-[#F25C05]/40 font-bold whitespace-nowrap flex-shrink-0 transition no-underline"
                : "px-3 py-1.5 rounded-xl hover:bg-white/10 hover:text-white text-slate-300 whitespace-nowrap transition flex-shrink-0 no-underline";
              const content = (
                <>
                  {item.highlight && <BookOpenIcon className="w-3.5 h-3.5 text-[#FF8A00] flex-shrink-0" />}
                  <span>{item.label}</span>
                </>
              );
              return item.external ? (
                <a key={item.href} href={item.href} className={className}>
                  {content}
                </a>
              ) : (
                <Link key={item.href} to={item.href} className={className}>
                  {content}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {/* ── 3. Mobile drawer ── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden font-poppins">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={closeMobileMenu} />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
            className="fixed inset-y-0 left-0 w-[85%] max-w-xs bg-white text-slate-900 shadow-2xl flex flex-col z-50"
          >
            <div className="bg-[#0A0E1A] text-white px-4 pt-4 pb-3.5 border-b border-white/[0.08]">
              <div className="flex items-center justify-between gap-3">
                <BrandMark compact onClick={closeMobileMenu} />
                <button
                  onClick={closeMobileMenu}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition flex-shrink-0"
                  aria-label="Close menu"
                  autoFocus
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
              <p className="mt-3 font-bold text-sm leading-tight text-white truncate">
                {isLoggedIn ? `Hello, ${userDisplayName}` : "Welcome to Yearnit"}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Browse Categories
                </p>
                <div className="space-y-1">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => {
                        closeMobileMenu();
                        handleQuickCategoryClick(c.value);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-700 transition"
                    >
                      {"drawerLabel" in c ? c.drawerLabel : c.label}
                    </button>
                  ))}
                </div>
              </div>

              {isLoggedIn && (
                <div className="border-t border-slate-100 pt-3">
                  <button
                    onClick={() => {
                      closeMobileMenu();
                      navigate("/profile");
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-800 bg-amber-50/50 hover:bg-amber-100/50 transition text-left"
                  >
                    <UserCircleIcon className="w-4 h-4 text-amber-500" />
                    My Profile &amp; Settings
                  </button>
                </div>
              )}

              {onOpenWishlist && (
                <div className="border-t border-slate-100 pt-3">
                  <button
                    onClick={() => {
                      closeMobileMenu();
                      onOpenWishlist();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <span className="flex items-center gap-2">
                      <HeartIcon className="w-4 h-4 text-rose-500" />
                      Saved Wishlist
                    </span>
                    {wishlistCount > 0 && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold rounded-full">
                        {wishlistCount}
                      </span>
                    )}
                  </button>
                </div>
              )}

              {showAdmin && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-bold text-purple-600 uppercase tracking-wider mb-2">
                    Admin Tools
                  </p>
                  <button
                    onClick={() => {
                      closeMobileMenu();
                      navigate("/admin/dashboard");
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 transition text-left"
                  >
                    <ShieldCheckIcon className="w-4 h-4 text-purple-600 flex-shrink-0" />
                    <span>Open Admin Console</span>
                  </button>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50">
              {isLoggedIn ? (
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 px-3 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    closeMobileMenu();
                    openLogIn();
                  }}
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5"
                >
                  <UserCircleIcon className="w-4 h-4" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

/* ───────────────────────── Small helpers ───────────────────────── */

function MenuItem({
  icon,
  label,
  onClick,
  className = "",
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-4 py-2 text-xs transition text-left ${className}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}