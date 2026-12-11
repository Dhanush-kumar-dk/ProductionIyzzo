import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "../firebase";
import AdminButton from "./AdminButton";
import { API_BASE_URL } from "../config/api";
import { getActiveTrackingId } from "../utils/affiliate";
import { verifyIsAdmin } from "../utils/admin";
import { getSavedDeals } from "../utils/wishlist";
import {
  getStoredThemePreference,
  resolveTheme,
  toggleTheme,
  THEME_EVENT,
} from "../utils/theme";
import type { ResolvedTheme } from "../utils/theme";
import {
  MagnifyingGlassIcon,
  UserCircleIcon,
  Bars3Icon,
  XMarkIcon,
  BookOpenIcon,
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  HeartIcon,
  ShieldCheckIcon,
  PlusCircleIcon,
  SunIcon,
  MoonIcon,
} from "@heroicons/react/24/outline";

interface TopBarProps {
  openLogIn: () => void;
  onOpenWishlist?: () => void;
  onCategorySelect?: (category: string) => void;
}

/* ───────────────────────── Constants ───────────────────────── */

const CATEGORIES = [
  { value: "All", label: "All categories", drawerLabel: "All reviewed products" },
  { value: "Audio", label: "Audio & Wearables" },
  { value: "Mobiles", label: "Mobiles & Tech" },
  { value: "Computers", label: "Computers & Tech" },
  { value: "Home", label: "Home & Kitchen" },
  { value: "Books", label: "Books & Mindset" },
  { value: "Health", label: "Health & Wellness" },
] as const;

const SUB_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Buyer guides", href: "/guides", highlight: true, external: true },
  { label: "How we test", href: "/how-we-test" },
  { label: "Authors", href: "/authors" },
  { label: "About", href: "/about" },
  { label: "Disclosure", href: "/affiliate-disclosure" },
  { label: "Contact", href: "/contact" },
];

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
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="relative flex items-center w-full bg-surface rounded-xl shadow-xs border border-border-control focus-within:ring-2 focus-within:ring-focus transition duration-150 overflow-hidden"
    >
      {showCategory && (
        <div className="relative border-r border-border hidden md:block flex-shrink-0">
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter search category"
            className="appearance-none bg-surface-sunken hover:bg-border/40 text-ink text-caption font-semibold min-h-[44px] py-2.5 pl-3.5 pr-8 cursor-pointer outline-none transition"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="w-4 h-4 text-ink-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      )}

      <div className="relative flex-1 flex items-center min-w-0">
        <input
          type="search"
          enterKeyHint="search"
          placeholder="Search earbuds, phones, laptops..."
          aria-label="Search products"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-h-[44px] py-2.5 px-3.5 text-body text-ink outline-none placeholder-ink-subtle bg-transparent [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="p-2 text-ink-subtle hover:text-ink mr-1 flex-shrink-0 transition rounded-full hover:bg-surface-sunken"
            aria-label="Clear search text"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      <button
        type="submit"
        disabled={isSearching || !value.trim()}
        className="bg-action hover:bg-action-hover text-on-action min-h-[44px] min-w-[44px] px-4 py-2 transition flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 m-1 rounded-lg"
        aria-label="Search"
      >
        {isSearching ? (
          <div className="w-4 h-4 border-2 border-on-action border-t-transparent rounded-full animate-spin" />
        ) : (
          <MagnifyingGlassIcon className="w-5 h-5" />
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
        className={`inline-flex items-center justify-center rounded-md bg-brand text-ink-inverse font-extrabold shadow-xs group-hover:opacity-95 transition ${
          compact ? "w-8 h-8 text-body-lg" : "w-9 h-9 text-h3"
        }`}
      >
        Y
      </span>
      <span className="text-ink-inverse font-extrabold text-h3 tracking-tight">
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
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [isSearching, setIsSearching] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(() => getSavedDeals().length);
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(getStoredThemePreference())
  );

  const menuRef = useRef<HTMLDivElement>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onTheme = (e: Event) => {
      const detail = (e as CustomEvent<{ resolved: ResolvedTheme }>).detail;
      if (detail?.resolved) setResolvedTheme(detail.resolved);
    };
    window.addEventListener(THEME_EVENT, onTheme);
    return () => window.removeEventListener(THEME_EVENT, onTheme);
  }, []);

  /* Auth state + admin verification */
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
      setIsAdmin(false);

      try {
        const verified = await verifyIsAdmin(currentUser);
        if (latestUid === currentUser.uid) {
          setIsAdmin(verified);
        }
      } catch (err) {
        console.error("Admin verification failed:", err);
        if (latestUid === currentUser.uid) setIsAdmin(false);
      }
    });

    return unsubscribe;
  }, []);

  /* Wishlist count sync */
  useEffect(() => {
    const update = () => setWishlistCount(getSavedDeals().length);
    window.addEventListener("wishlistUpdated", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("wishlistUpdated", update);
      window.removeEventListener("storage", update);
    };
  }, []);

  /* User dropdown */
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

  /* Mobile drawer */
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
        navigate("/#featured-catalog");
      }
    },
    [onCategorySelect, navigate]
  );

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const email = user?.email ?? storedEmail;
  const isLoggedIn = authReady ? !!user : !!storedEmail;
  const showAdmin = isLoggedIn && isAdmin;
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
      <header className="font-sans w-full bg-surface-inverse text-ink-inverse shadow-sm sticky top-0 z-header border-b border-border-inverse">
        <div className="yn-container px-3 sm:px-6 lg:px-12 py-2.5 sm:py-3 flex items-center gap-2 sm:gap-4 lg:gap-6">
          {/* Left: menu toggle + brand */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-ink-inverse-muted hover:text-ink-inverse hover:bg-surface-inverse-raised transition"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
            >
              <Bars3Icon className="w-6 h-6" />
            </button>
            <BrandMark />
          </div>

          {/* Center: search */}
          <div className="hidden sm:flex flex-1 min-w-0 justify-center">
            <div className="w-full max-w-2xl">
              <SearchBar {...searchProps} showCategory />
            </div>
          </div>

          {/* Right: theme toggle, wishlist, admin, account */}
          <div className="flex items-center gap-2 flex-shrink-0 ml-auto sm:ml-0">
            <button
              type="button"
              onClick={() => setResolvedTheme(toggleTheme())}
              aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-ink-inverse-muted hover:text-ink-inverse hover:bg-surface-inverse-raised border border-transparent hover:border-border-inverse transition"
            >
              {resolvedTheme === "dark" ? (
                <SunIcon className="w-5 h-5" />
              ) : (
                <MoonIcon className="w-5 h-5" />
              )}
            </button>

            {onOpenWishlist && (
              <button
                type="button"
                onClick={onOpenWishlist}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-ink-inverse-muted hover:text-ink-inverse hover:bg-surface-inverse-raised transition relative group border border-transparent hover:border-border-inverse"
                aria-label={`Saved deals (${wishlistCount})`}
                title="Saved deals"
              >
                <HeartIcon className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-brand text-ink-inverse rounded-full text-caption font-bold flex items-center justify-center shadow-xs">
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
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 min-h-[44px] px-2.5 py-1.5 rounded-lg bg-surface-inverse-raised hover:bg-border-inverse border border-border-inverse transition text-left"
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
                      className="w-7 h-7 rounded-full object-cover border border-brand flex-shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-brand text-ink-inverse font-bold flex items-center justify-center text-caption flex-shrink-0">
                      {avatarInitial}
                    </div>
                  )}
                  <div className="hidden md:block leading-tight pr-0.5 min-w-0">
                    <span className="text-caption text-ink-inverse-muted block truncate max-w-[110px]">
                      Hello, {userDisplayName}
                    </span>
                    <span className="text-caption font-semibold text-ink-inverse flex items-center gap-1">
                      Account <ChevronDownIcon className="w-3.5 h-3.5 text-ink-inverse-muted" />
                    </span>
                  </div>
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] bg-surface rounded-xl shadow-xl border border-border py-2 z-modal text-ink animate-fade-in font-sans"
                  >
                    <div className="px-4 py-3 border-b border-border bg-surface-sunken rounded-t-xl">
                      <p className="text-caption text-ink-subtle font-medium">Signed in as</p>
                      <p className="text-label text-ink truncate mt-0.5">{email}</p>
                    </div>

                    <div className="py-1">
                      <MenuItem
                        icon={<UserCircleIcon className="w-4 h-4 text-action flex-shrink-0" />}
                        label="My profile & settings"
                        className="text-ink hover:bg-surface-sunken font-semibold"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigate("/profile");
                        }}
                      />
                      {onOpenWishlist && (
                        <MenuItem
                          icon={<HeartIcon className="w-4 h-4 text-danger flex-shrink-0" />}
                          label={`Saved wishlist (${wishlistCount})`}
                          className="text-ink-muted hover:bg-surface-sunken font-semibold"
                          onClick={() => {
                            setUserMenuOpen(false);
                            onOpenWishlist();
                          }}
                        />
                      )}
                      {showAdmin && (
                        <>
                          <MenuItem
                            icon={<PlusCircleIcon className="w-4 h-4 text-action flex-shrink-0" />}
                            label="Add & manage products"
                            className="text-action hover:bg-brand-tint font-semibold"
                            onClick={() => {
                              setUserMenuOpen(false);
                              navigate("/admin/products");
                            }}
                          />
                          <MenuItem
                            icon={<ShieldCheckIcon className="w-4 h-4 text-info flex-shrink-0" />}
                            label="Admin dashboard"
                            className="text-info hover:bg-info-bg font-semibold"
                            onClick={() => {
                              setUserMenuOpen(false);
                              navigate("/admin/dashboard");
                            }}
                          />
                        </>
                      )}
                    </div>

                    <div className="border-t border-border pt-1">
                      <MenuItem
                        icon={<ArrowRightOnRectangleIcon className="w-4 h-4" />}
                        label="Sign out"
                        className="py-2.5 text-danger hover:bg-danger-bg font-semibold"
                        onClick={handleLogout}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={openLogIn}
                className="yn-btn yn-btn--action whitespace-nowrap"
              >
                <UserCircleIcon className="w-4 h-4 flex-shrink-0" />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile search */}
        <div className="sm:hidden px-3 pb-3 pt-0">
          <SearchBar {...searchProps} showCategory={false} />
        </div>

        {/* Sub-nav */}
        <nav aria-label="Site sections" className="bg-surface-inverse-raised text-caption text-ink-inverse-muted border-t border-border-inverse font-semibold">
          <div className="yn-container px-3 sm:px-6 lg:px-12 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none touch-scroll">
            {SUB_NAV_LINKS.map((item) => {
              const className = item.highlight
                ? "flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-brand/15 text-brand-soft hover:bg-brand/25 border border-brand-soft/40 font-semibold whitespace-nowrap flex-shrink-0 transition no-underline"
                : "flex items-center min-h-[36px] px-3 py-1.5 rounded-lg hover:bg-border-inverse hover:text-ink-inverse text-ink-inverse-muted whitespace-nowrap transition flex-shrink-0 no-underline";
              const content = (
                <>
                  {item.highlight && <BookOpenIcon className="w-4 h-4 text-brand-soft flex-shrink-0" />}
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

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-modal lg:hidden font-sans">
          <div className="fixed inset-0 bg-overlay backdrop-blur-sm" onClick={closeMobileMenu} />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
            className="fixed inset-y-0 left-0 w-[85%] max-w-xs bg-surface text-ink shadow-xl flex flex-col z-modal"
          >
            <div className="bg-surface-inverse text-ink-inverse px-4 pt-4 pb-3.5 border-b border-border-inverse">
              <div className="flex items-center justify-between gap-3">
                <BrandMark compact onClick={closeMobileMenu} />
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-ink-inverse-muted hover:text-ink-inverse hover:bg-surface-inverse-raised transition flex-shrink-0"
                  aria-label="Close menu"
                  autoFocus
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
              <p className="mt-3 font-bold text-body text-ink-inverse truncate">
                {isLoggedIn ? `Hello, ${userDisplayName}` : "Welcome to Yearnit"}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
              <div>
                <p className="yn-overline text-ink-subtle mb-2">
                  Browse categories
                </p>
                <div className="space-y-1">
                  {CATEGORIES.map((c) => (
                    <button
                      type="button"
                      key={c.value}
                      onClick={() => {
                        closeMobileMenu();
                        handleQuickCategoryClick(c.value);
                      }}
                      className="w-full min-h-[44px] text-left px-3 py-2 rounded-lg text-label text-ink-muted hover:bg-brand-tint hover:text-action transition"
                    >
                      {"drawerLabel" in c ? c.drawerLabel : c.label}
                    </button>
                  ))}
                </div>
              </div>

              {isLoggedIn && (
                <div className="border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu();
                      navigate("/profile");
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-lg text-label text-ink bg-brand-tint hover:bg-brand/15 transition text-left"
                  >
                    <UserCircleIcon className="w-4 h-4 text-action" />
                    My profile &amp; settings
                  </button>
                </div>
              )}

              {onOpenWishlist && (
                <div className="border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu();
                      onOpenWishlist();
                    }}
                    className="w-full min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg text-label text-ink-muted hover:bg-surface-sunken transition"
                  >
                    <span className="flex items-center gap-2">
                      <HeartIcon className="w-4 h-4 text-danger" />
                      Saved wishlist
                    </span>
                    {wishlistCount > 0 && (
                      <span className="px-2 py-0.5 bg-brand-tint text-action text-caption font-bold rounded-full">
                        {wishlistCount}
                      </span>
                    )}
                  </button>
                </div>
              )}

              {showAdmin && (
                <div className="border-t border-border pt-3">
                  <p className="yn-overline text-info mb-2">
                    Admin tools
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu();
                      navigate("/admin/dashboard");
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-lg text-label text-info bg-info-bg hover:opacity-90 transition text-left"
                  >
                    <ShieldCheckIcon className="w-4 h-4 text-info flex-shrink-0" />
                    <span>Open admin console</span>
                  </button>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-border bg-surface-sunken">
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="yn-btn w-full bg-danger-bg hover:opacity-90 text-danger"
                >
                  <ArrowRightOnRectangleIcon className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu();
                    openLogIn();
                  }}
                  className="yn-btn yn-btn--action w-full"
                >
                  <UserCircleIcon className="w-4 h-4" />
                  <span>Sign in</span>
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
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`w-full min-h-[44px] flex items-center gap-2.5 px-4 py-2 text-body transition text-left ${className}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
