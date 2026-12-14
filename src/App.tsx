import { BrowserRouter as Router, Route, Routes, useLocation, Navigate, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useRef, lazy, Suspense, useCallback } from "react";
import type { ReactElement } from "react";
import { AnimatePresence } from "framer-motion";
import PageTransition, { TopProgressBar } from "./components/PageTransition";
import ErrorBoundary from "./components/ErrorBoundary";
import SiteLayout from "./components/layout/SiteLayout";
import HeroBanner from "./components/HeroBanner";
import CategoryStrip from "./components/CategoryStrip";
import ProductGrid from "./components/ProductGrid";
import ValueStrip from "./components/ValueStrip";
import DealsNewsletter from "./components/DealsNewsletter";
import HomeFaq from "./components/HomeFaq";
import CookieConsent from "./components/CookieConsent";
import InstallAppPrompt from "./components/InstallAppPrompt";
import { UIProvider } from "./context/UIContext";
import { useCatalog } from "./hooks/useCatalog";
import { getCategory } from "./data/categories";
import type { Product } from "./data/products";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { initAllTrackers, trackPageView } from "./utils/tracking";
import { installAffiliateLinkRefresher } from "./utils/userTrackingId";
import { captureAttribution } from "./utils/attribution";
import { updateSEO, DEFAULT_OG_IMAGE } from "./utils/seo";

// Bootstrap (CSS + JS bundle) was imported here alongside Tailwind. Nothing used it,
// it added ~80 KB gzipped, and its reboot styles fought Tailwind (hence the
// `!important` footer overrides that are now gone).

const AdminDashboard = lazy(() => import("./admin/AdminDashboard"));
const SearchResults = lazy(() => import("./components/SearchResults"));
const AdminUpload = lazy(() => import("./admin/AdminUpload"));
const AdminOrders = lazy(() => import("./admin/AdminOrders"));
const AdminUsers = lazy(() => import("./admin/AdminUsers"));
const AdminProducts = lazy(() => import("./admin/AdminProducts"));
const NotFound = lazy(() => import("./components/NotFound"));
const AdLandingPage = lazy(() => import("./components/AdLandingPage"));
const PrivacyPolicy = lazy(() => import("./components/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./components/TermsOfService"));
const AboutPage = lazy(() => import("./components/AboutPage"));
const HowWeTestPage = lazy(() => import("./components/HowWeTestPage"));
const AuthorsPage = lazy(() => import("./components/AuthorsPage"));
const AffiliateDisclosure = lazy(() => import("./components/AffiliateDisclosure"));
const ContactPage = lazy(() => import("./components/ContactPage"));
const ProductDetailPage = lazy(() => import("./components/ProductDetailPage"));
const UserProfilePage = lazy(() => import("./components/profile/UserProfilePage"));

const HOME_JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Yearnit",
    url: "https://yearnit.in/",
    description: "Independent product reviews and curated buyer guides in India.",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://yearnit.in/search/{search_term_string}",
      "query-input": "required name=search_term_string",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Yearnit",
    url: "https://yearnit.in/",
    logo: "https://yearnit.in/logo.png",
    description: "Independent product evaluation and review publication.",
    foundingDate: "2024",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "Customer Support",
      url: "https://yearnit.in/contact",
      availableLanguage: ["English", "Hindi"],
    },
  },
];

/** SPA route changes: tracking + attribution. */
function RouteTracker() {
  const location = useLocation();
  const isFirstLoad = useRef(true);

  useEffect(() => {
    initAllTrackers();
    installAffiliateLinkRefresher();
    captureAttribution();
    // index.html already fired the first Meta PageView.
    trackPageView(location.pathname, { skipMetaPixel: isFirstLoad.current });
    isFirstLoad.current = false;
  }, [location.pathname]);

  return null;
}

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-8" role="status">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      <span className="text-xs font-medium text-ink-400">Loading…</span>
    </div>
  );
}

function HomePage() {
  const products = useCatalog();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Category lives in the URL (?category=audio) so filtered views can be shared and bookmarked.
  const categoryId = getCategory(searchParams.get("category"))?.id ?? "all";
  const setCategory = useCallback(
    (id: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (id === "all") next.delete("category");
          else next.set("category", id);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Top-scored products (with an image) for the hero's 3D showcase, best first ("Editor's pick").
  // Six candidates: the showcase keeps the first three whose photos cut out to a clean PNG.
  const heroPicks = useMemo(
    () =>
      products
        .filter((p): p is Product => Boolean(p.image) && (p.yearnitScore ?? 0) > 0)
        .sort((a, b) => (b.yearnitScore ?? 0) - (a.yearnitScore ?? 0))
        .slice(0, 6),
    [products]
  );

  useEffect(() => {
    updateSEO({
      title: "Yearnit - Independent Product Reviews & Curated Buyer Guides",
      description:
        "Yearnit provides independent product reviews, in-depth buyer guides, and curated recommendations across electronics, audio, home essentials, and lifestyle.",
      image: DEFAULT_OG_IMAGE,
      url: "https://yearnit.in/",
      type: "website",
      keywords: [
        "Product Reviews India",
        "Electronics Buyer Guides",
        "Best Earbuds India",
        "Best Smartphones 2026",
        "Unbiased Tech Comparisons",
        "Yearnit",
      ],
      jsonLd: HOME_JSON_LD,
    });
  }, []);

  // React Router doesn't scroll to #hash targets; do it once the page has rendered.
  useEffect(() => {
    if (location.hash !== "#featured-catalog") return;
    const id = requestAnimationFrame(() => document.getElementById("featured-catalog")?.scrollIntoView({ behavior: "smooth" }));
    return () => cancelAnimationFrame(id);
  }, [location.hash]);

  const scrollToCatalog = () => document.getElementById("featured-catalog")?.scrollIntoView({ behavior: "smooth" });

  return (
    <SiteLayout onCategorySelect={setCategory}>
      <div className="mx-auto flex w-full max-w-none flex-col gap-8 px-3 pb-12 pt-4 sm:gap-10 sm:px-6 sm:pt-6 lg:px-8">
        <div className="flex flex-col gap-4">
          <HeroBanner onExploreClick={scrollToCatalog} picks={heroPicks} reviewCount={products.length} />
          <ValueStrip />
        </div>
        <div className="flex flex-col gap-5">
          <CategoryStrip selectedCategory={categoryId} onSelectCategory={setCategory} />
          <ProductGrid products={products} categoryId={categoryId} onCategoryChange={setCategory} />
        </div>
        <DealsNewsletter />
        <HomeFaq />
      </div>
    </SiteLayout>
  );
}

const ROUTES: { path: string; element: ReactElement }[] = [
  { path: "/", element: <HomePage /> },
  { path: "/lp", element: <AdLandingPage /> },
  { path: "/privacy", element: <PrivacyPolicy /> },
  { path: "/privacy-policy", element: <PrivacyPolicy /> },
  { path: "/terms", element: <TermsOfService /> },
  { path: "/about", element: <AboutPage /> },
  { path: "/how-we-test", element: <HowWeTestPage /> },
  { path: "/authors", element: <AuthorsPage /> },
  { path: "/affiliate-disclosure", element: <AffiliateDisclosure /> },
  { path: "/contact", element: <ContactPage /> },
  { path: "/profile", element: <UserProfilePage /> },
  { path: "/profile/:tab", element: <UserProfilePage /> },
  { path: "/product/:id", element: <ProductDetailPage /> },
  { path: "/p/:id", element: <ProductDetailPage /> },
  { path: "/search/:searchTerm", element: <SearchResults /> },
  { path: "/admin/dashboard", element: <AdminDashboard /> },
  { path: "/admin/products", element: <AdminProducts /> },
  { path: "/admin/upload", element: <AdminUpload /> },
  { path: "/admin/orders", element: <AdminOrders /> },
  { path: "/admin/users", element: <AdminUsers /> },
  { path: "*", element: <NotFound /> },
];

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <Suspense fallback={<PageFallback />}>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          {ROUTES.map(({ path, element }) => (
            <Route key={path} path={path} element={<PageTransition>{element}</PageTransition>} />
          ))}
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
        <UIProvider>
          <TopProgressBar />
          <RouteTracker />
          <AnimatedRoutes />
          <CookieConsent />
          <InstallAppPrompt />
        </UIProvider>
      </Router>
      <Analytics />
      <SpeedInsights />
    </ErrorBoundary>
  );
}
