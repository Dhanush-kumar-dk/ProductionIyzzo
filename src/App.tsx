import { BrowserRouter as Router, Route, Routes, useLocation, Navigate } from "react-router-dom";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { AnimatePresence } from "framer-motion";
import PageTransition, { TopProgressBar } from "./components/PageTransition";
import ErrorBoundary from "./components/ErrorBoundary";
import TopBar from "./components/TopBar";
import LogIn from "./components/Login";
import Carousel from "./components/Carousel";
import HeroBanner from "./components/HeroBanner";
import FeaturedGuidesGrid from "./components/FeaturedGuidesGrid";
import CategoryStrip from "./components/CategoryStrip";
import TrustFeatures from "./components/TrustFeatures";
import DealsNewsletter from "./components/DealsNewsletter";
import Footer from "./components/Footer";
import SavedDealsModal from "./components/SavedDealsModal";
import CookieConsent from "./components/CookieConsent";
import InstallAppPrompt from "./components/InstallAppPrompt";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";

// Lazy-loaded secondary & admin routes to optimize initial bundle performance
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));
const SearchResults = lazy(() => import("./components/SearchResults"));
const AdminUpload = lazy(() => import("./components/AdminUpload"));
const AdminOrders = lazy(() => import("./components/AdminOrders"));
const AdminUsers = lazy(() => import("./components/AdminUsers"));
const AdminProducts = lazy(() => import("./components/AdminProducts"));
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

import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { initAllTrackers, trackPageView } from "./utils/tracking";
import { captureAttribution } from "./utils/attribution";
import { updateSEO, DEFAULT_OG_IMAGE } from "./utils/seo";

/**
 * Route Tracker Component: handles SPA route transitions and attribution captures
 */
function RouteTracker() {
  const location = useLocation();
  const isFirstLoad = useRef(true);

  useEffect(() => {
    initAllTrackers();
    captureAttribution();
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      trackPageView(location.pathname, { skipMetaPixel: true });
    } else {
      trackPageView(location.pathname);
    }
  }, [location.pathname]);

  return null;
}

/**
 * Lightweight loading skeleton for lazy-loaded route transitions
 */
function PageFallback() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-3">
      <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      <span className="text-caption font-medium text-ink-muted">Loading page...</span>
    </div>
  );
}

function HomePage() {
  const [openLogIn, setOpenLogIn] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("");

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
        "Curated Deals & Cashback",
        "Unbiased Tech Comparisons",
        "Yearnit",
      ],
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "Yearnit",
          "url": "https://yearnit.in/",
          "description": "Independent product reviews and curated buyer guides in India.",
          "potentialAction": {
            "@type": "SearchAction",
            "target": "https://yearnit.in/search/{search_term_string}",
            "query-input": "required name=search_term_string",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "Yearnit",
          "url": "https://yearnit.in/",
          "logo": "https://yearnit.in/logo.png",
          "description": "Independent product evaluation and review publication.",
          "foundingDate": "2024",
          "contactPoint": {
            "@type": "ContactPoint",
            "contactType": "Customer Support",
            "url": "https://yearnit.in/contact",
            "availableLanguage": ["English", "Hindi"],
          },
        },
      ],
    });
  }, []);

  const scrollToGuides = () => {
    const el = document.getElementById("top-guides");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen w-full bg-surface-page flex flex-col font-sans text-ink">
      {/* Login Modal */}
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-overlay z-modal flex items-center justify-center p-3 sm:p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}

      {/* Saved Deals Drawer */}
      <SavedDealsModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
      />

      {/* Main Header */}
      <TopBar
        openLogIn={() => setOpenLogIn(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onCategorySelect={setSelectedCategory}
      />

      {/* Main Page Flow: Lead with Hero + Top 6 Guides */}
      <main className="flex-1 space-y-8 md:space-y-10 pb-8 md:pb-10">
        {/* Editorial Hero with Homepage H1 */}
        <HeroBanner onExploreClick={scrollToGuides} />

        {/* Top 6 Buyer Guides Right Below the Hero */}
        <FeaturedGuidesGrid />

        {/* Quick Category Filter Chips */}
        <CategoryStrip
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* Reviewed Products Grid with Filter Toolbar */}
        <Carousel
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* Editorial Trust & Methodology Links */}
        <TrustFeatures />

        {/* WhatsApp Price-Drop Alerts */}
        <DealsNewsletter />
      </main>

      {/* Comprehensive Footer */}
      <Footer />
    </div>
  );
}

/**
 * Animated Routes Wrapper: enables smooth AnimatePresence page transitions across all routes
 */
function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Suspense fallback={<PageFallback />}>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><HomePage /></PageTransition>} />
          <Route path="/lp" element={<PageTransition><AdLandingPage /></PageTransition>} />
          <Route path="/privacy" element={<PageTransition><PrivacyPolicy /></PageTransition>} />
          <Route path="/privacy-policy" element={<PageTransition><PrivacyPolicy /></PageTransition>} />
          <Route path="/terms" element={<PageTransition><TermsOfService /></PageTransition>} />
          <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
          <Route path="/how-we-test" element={<PageTransition><HowWeTestPage /></PageTransition>} />
          <Route path="/authors" element={<PageTransition><AuthorsPage /></PageTransition>} />
          <Route path="/affiliate-disclosure" element={<PageTransition><AffiliateDisclosure /></PageTransition>} />
          <Route path="/contact" element={<PageTransition><ContactPage /></PageTransition>} />
          <Route path="/profile" element={<PageTransition><UserProfilePage /></PageTransition>} />
          <Route path="/profile/:tab" element={<PageTransition><UserProfilePage /></PageTransition>} />
          <Route path="/product/:id" element={<PageTransition><ProductDetailPage /></PageTransition>} />
          <Route path="/p/:id" element={<PageTransition><ProductDetailPage /></PageTransition>} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<PageTransition><AdminDashboard /></PageTransition>} />
          <Route path="/admin/products" element={<PageTransition><AdminProducts /></PageTransition>} />
          <Route path="/search/:searchTerm" element={<PageTransition><SearchResults /></PageTransition>} />
          <Route path="/admin/upload" element={<PageTransition><AdminUpload /></PageTransition>} />
          <Route path="/admin/orders" element={<PageTransition><AdminOrders /></PageTransition>} />
          <Route path="/admin/users" element={<PageTransition><AdminUsers /></PageTransition>} />
          <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <TopProgressBar />
        <RouteTracker />
        <AnimatedRoutes />
        <CookieConsent />
        <InstallAppPrompt />
      </Router>
      <Analytics />
      <SpeedInsights />
    </ErrorBoundary>
  );
}

export default App;