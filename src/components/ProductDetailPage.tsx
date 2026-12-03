import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import TopBar from "./TopBar";
import LogIn from "./Login";
import Footer from "./Footer";
import ProductCard from "./ProductCard";
import PriceHistoryTracker from "./PriceHistoryTracker";
import {
  getProductById,
  getProductByIdAsync,
  getRelatedProducts,
  getProductPath,
  getProductCanonicalUrl,
  DEFAULT_LAST_UPDATED,
  DEFAULT_PRICE_AS_OF,
  Product,
} from "../data/products";
import { getAuthorById, getAuthorForCategory } from "../data/authors";
import { buildAffiliateUrl } from "../utils/affiliate";
import { calculateProductPricing } from "../utils/pricing";
import { updateSEO } from "../utils/seo";
import { metaEvents, parsePriceValue } from "../utils/tracking";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  ArrowTopRightOnSquareIcon,
  ShareIcon,
  ClockIcon,
  BeakerIcon,
  ChatBubbleLeftRightIcon,
  BellAlertIcon,
} from "@heroicons/react/24/solid";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const stateProduct = (location.state as { product?: Product } | null)?.product ?? null;
  const lastTrackedViewIdRef = useRef<string | null>(null);
  const verdictCardRef = useRef<HTMLDivElement | null>(null);

  const [product, setProduct] = useState<Product | null>(() => {
    if (!id) return stateProduct;
    return getProductById(id) ?? stateProduct ?? null;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    if (!id) return false;
    return !(getProductById(id) || stateProduct);
  });
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [openLogIn, setOpenLogIn] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [alertTrigger, setAlertTrigger] = useState(0);
  const [isPastVerdict, setIsPastVerdict] = useState(false);
  const [, setCatalogVersion] = useState(0);

  // Resolve product: cache first, then Supabase (shared links / fresh browsers), then route state
  useEffect(() => {
    window.scrollTo(0, 0);

    if (!id) {
      setProduct(stateProduct);
      setLoading(false);
      return;
    }

    const cached = getProductById(id);
    if (cached) {
      setProduct(cached);
      setLoading(false);
      return;
    }

    if (stateProduct) {
      setProduct(stateProduct);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setProduct(null);
    setLoading(true);

    getProductByIdAsync(id)
      .then((found) => {
        if (cancelled) return;
        setProduct(found ?? null);
        setLoading(false);
      })
      .catch((err) => {
        console.warn("Failed to load product:", err);
        if (cancelled) return;
        setProduct(null);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, stateProduct]);

  // Canonicalize legacy /product/:id or <slug>-<id> URLs to clean /product/<slug>
  useEffect(() => {
    if (!product) return;
    const canonicalPath = getProductPath(product);
    if (location.pathname !== canonicalPath) {
      navigate(`${canonicalPath}${location.search}${location.hash}`, {
        replace: true,
        state: location.state,
      });
    }
  }, [product, location.pathname, location.search, location.hash, location.state, navigate]);

  useEffect(() => {
    const onCatalogUpdated = () => setCatalogVersion((v) => v + 1);
    window.addEventListener("catalogUpdated", onCatalogUpdated);
    return () => window.removeEventListener("catalogUpdated", onCatalogUpdated);
  }, []);

  // Show desktop sticky bottom bar when user scrolls past the Verdict Card
  useEffect(() => {
    const el = verdictCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsPastVerdict(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product]);

  // Gallery image + SEO + Meta Pixel ViewContent whenever product resolves
  useEffect(() => {
    if (!product) return;
    const found = product;
    const canonicalPath = getProductPath(found);
    setSelectedImage(found.image);

    if (location.pathname === canonicalPath && lastTrackedViewIdRef.current !== found.id) {
      lastTrackedViewIdRef.current = found.id;
      metaEvents.viewContent({
        content_ids: [found.id],
        content_name: found.name,
        content_category: found.category || "Everyday Essentials",
        content_type: "product",
        value: parsePriceValue(found.price),
        currency: "INR",
      });
    }

    const pricing = calculateProductPricing(found.price, found.mrp);
    const brandName = found.name.split(" ")[0] || "Yearnit";
    const canonicalUrl = getProductCanonicalUrl(found);

    const productJsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": found.name,
      "image": [found.image, found.image1, found.image2].filter(Boolean),
      "description":
        found.summary ||
        found.shortDetail ||
        `Independent editorial review, specifications, pros, and cons for ${found.name}.`,
      "sku": found.id,
      "mpn": found.id,
      "brand": {
        "@type": "Brand",
        "name": brandName,
      },
    };

    if (pricing.currentPrice !== null) {
      productJsonLd.offers = {
        "@type": "Offer",
        "url": buildAffiliateUrl(found.url),
        "priceCurrency": "INR",
        "price": String(pricing.currentPrice),
        "itemCondition": "https://schema.org/NewCondition",
      };
    }

    if (
      typeof found.rating === "number" &&
      found.rating > 0 &&
      typeof found.ratingCount === "number" &&
      found.ratingCount > 0
    ) {
      productJsonLd.aggregateRating = {
        "@type": "AggregateRating",
        "ratingValue": found.rating,
        "reviewCount": found.ratingCount,
        "bestRating": 5,
        "worstRating": 1,
      };
    }

    const breadcrumbsJsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://yearnit.in/",
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": found.category || "Reviewed Products",
          "item": "https://yearnit.in/#featured-catalog",
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": found.name,
          "item": canonicalUrl,
        },
      ],
    };

    updateSEO({
      title: `${found.name} — Yearnit Editorial Review & Price History`,
      description: `Independent Yearnit verdict, specs, pros, cons, and price history for ${found.name}. ${found.verdictLine || found.summary || ""}`,
      image: found.image,
      url: canonicalUrl,
      type: "product",
      keywords: [
        found.name,
        `${found.name} review`,
        `${found.name} price history`,
        found.category || "Tech Review",
        "India Review",
        "Buyer Guide",
      ],
      jsonLd: [productJsonLd, breadcrumbsJsonLd],
    });
  }, [product, location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F9FA] flex flex-col font-poppins text-gray-900">
        <TopBar openLogIn={() => setOpenLogIn(true)} />
        {openLogIn && (
          <div className="fixed inset-0 backdrop-blur-sm bg-zinc-900/60 z-50 flex items-center justify-center p-3 sm:p-4">
            <LogIn onClose={() => setOpenLogIn(false)} />
          </div>
        )}
        <main className="flex-1 flex flex-col items-center justify-center gap-3 py-24">
          <div className="w-10 h-10 border-4 border-[#F25C05] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500 font-medium">Loading review…</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#F7F9FA] flex flex-col font-poppins text-gray-900">
        <TopBar openLogIn={() => setOpenLogIn(true)} />
        {openLogIn && (
          <div className="fixed inset-0 backdrop-blur-sm bg-zinc-900/60 z-50 flex items-center justify-center p-3 sm:p-4">
            <LogIn onClose={() => setOpenLogIn(false)} />
          </div>
        )}
        <main className="flex-1 max-w-4xl mx-auto px-4 py-16 text-center">
          <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              Product Review Not Found
            </h1>
            <p className="text-sm text-gray-600 mb-6">
              The product you are looking for may have been updated or moved.
            </p>
            <button
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#F25C05] hover:bg-[#d94f00] text-white font-bold text-xs rounded-xl shadow-sm transition"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              <span>Back to Yearnit Home</span>
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const affiliateUrl = buildAffiliateUrl(product.url);
  const relatedProducts = getRelatedProducts(product.id, product.category, 4);
  const author = product.reviewedBy
    ? getAuthorById(product.reviewedBy)
    : getAuthorForCategory(product.category);
  const lastUpdated = product.lastUpdated || DEFAULT_LAST_UPDATED;
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;
  const pricing = calculateProductPricing(product.price, product.mrp);

  const galleryImages = [
    product.image,
    product.image1,
    product.image2,
    ...(product.additionalImages || []),
  ].filter((img): img is string => Boolean(img && img.trim().length > 0));

  // Show star rating and count ONLY if live/verified values exist (never fallback 4.2 / 1.4k)
  const hasLiveRating =
    typeof product.rating === "number" &&
    product.rating > 0 &&
    typeof product.ratingCount === "number" &&
    product.ratingCount > 0;

  const yearnitScore =
    typeof product.yearnitScore === "number" && product.yearnitScore > 0
      ? product.yearnitScore
      : null;
  const bestForText = product.bestFor?.trim() || product.whoItsFor?.trim() || "";
  const skipIfText = product.skipIf?.trim() || "";
  const verdictLineText = product.verdictLine?.trim() || "";

  // Clean non-empty highlights
  const highlightBullets: string[] = [];
  if (product.shortDetail && product.shortDetail.trim()) {
    product.shortDetail
      .split("•")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .forEach((s) => highlightBullets.push(s));
  }
  if (highlightBullets.length === 0 && product.pros && product.pros.length > 0) {
    product.pros.filter((p) => p.trim().length > 0).forEach((p) => highlightBullets.push(p.trim()));
  }

  const handleShare = () => {
    const shareUrl = getProductCanonicalUrl(product, window.location.origin);
    if (navigator.share) {
      navigator.share({
        title: product.name,
        url: shareUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handleCheckPrice = () => {
    if (!product) return;
    metaEvents.initiateCheckout({
      content_ids: [product.id],
      content_name: product.name,
      content_category: product.category || "Everyday Essentials",
      content_type: "product",
      num_items: 1,
      value: parsePriceValue(product.price),
      currency: "INR",
    });
  };

  const handleOpenAlert = () => {
    setAlertTrigger((n) => n + 1);
    const el = document.getElementById("price-history");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FA] flex flex-col font-poppins text-[#0F1111] selection:bg-orange-200">
      <TopBar openLogIn={() => setOpenLogIn(true)} />
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-zinc-900/60 z-50 flex items-center justify-center p-3 sm:p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}

      <main className="flex-1 max-w-[1320px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24">
        {/* 1. Breadcrumb Bar */}
        <div className="flex items-center justify-between text-xs text-slate-500 mb-4 pb-2 border-b border-slate-200/80 gap-2">
          <nav className="flex items-center gap-1.5 overflow-x-auto scrollbar-none whitespace-nowrap min-w-0 pr-2">
            <Link to="/" className="text-[#007185] hover:underline font-medium">
              Home
            </Link>
            <span className="text-slate-400">›</span>
            {product.category && (
              <>
                <Link
                  to="/#featured-catalog"
                  className="text-[#007185] hover:underline font-medium"
                >
                  {product.category}
                </Link>
                <span className="text-slate-400">›</span>
              </>
            )}
            <span className="text-slate-700 font-normal truncate max-w-xs sm:max-w-md">
              {product.name}
            </span>
          </nav>

          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white px-2.5 py-1 rounded-md border border-slate-300 shadow-2xs hover:bg-slate-50 transition flex-shrink-0"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Back</span>
          </button>
        </div>

        {/* 2. Title, Author E-E-A-T Byline & Live Rating Header */}
        <header className="mb-5 space-y-2.5">
          {product.category && (
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#F25C05] bg-orange-50 border border-orange-200/80 px-2.5 py-0.5 rounded-full">
              {product.category}
            </span>
          )}

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-950 leading-snug break-words">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
            <Link
              to="/authors"
              className="inline-flex items-center gap-2 font-bold text-slate-900 hover:text-[#F25C05] no-underline"
            >
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#F25C05] to-[#FF8A00] text-white text-[10px] font-black flex items-center justify-center">
                {author.initials}
              </span>
              <span>Reviewed by {author.name}</span>
            </Link>

            <span className="text-slate-400 hidden sm:inline">•</span>
            <span>{author.role}</span>

            <span className="text-slate-400 hidden sm:inline">•</span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
              <span>Updated {lastUpdated}</span>
            </span>

            <span className="text-slate-400 hidden sm:inline">•</span>
            <Link
              to="/how-we-test"
              className="inline-flex items-center gap-1 font-semibold text-[#007185] hover:underline"
            >
              <BeakerIcon className="w-3.5 h-3.5" />
              <span>How we test</span>
            </Link>

            {hasLiveRating && product.rating && product.ratingCount && (
              <>
                <span className="text-slate-400 hidden sm:inline">•</span>
                <div className="inline-flex items-center gap-1.5">
                  <div className="flex items-center text-[#FFA41C]">
                    {[...Array(5)].map((_, i) => (
                      <svg
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.floor(product.rating!)
                            ? "fill-[#FFA41C] text-[#FFA41C]"
                            : i < product.rating!
                            ? "fill-[#FFA41C]/60 text-[#FFA41C]"
                            : "text-gray-200 fill-gray-200"
                        }`}
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <span className="font-bold text-slate-900">{product.rating.toFixed(1)}</span>
                  <span className="text-slate-500">
                    ({product.ratingCount.toLocaleString("en-IN")} ratings)
                  </span>
                </div>
              </>
            )}
          </div>
        </header>

        {/* =========================================================================
            3. TWO-COLUMN DESKTOP (60% GALLERY / 40% YEARNIT VERDICT CARD)
               SINGLE-COLUMN MOBILE (VERDICT CARD DIRECTLY UNDER IMAGES)
           ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 lg:gap-8 items-start mb-8">
          {/* LEFT COLUMN (60% on desktop): Image Gallery */}
          <div className="lg:col-span-6 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/90 shadow-xs">
            <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 items-start">
              {galleryImages.length > 1 && (
                <div className="flex sm:flex-col gap-2 overflow-x-auto sm:overflow-y-auto max-h-[460px] pb-1 sm:pb-0 scrollbar-thin flex-shrink-0 w-full sm:w-16">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(img)}
                      onMouseEnter={() => setSelectedImage(img)}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg border-2 p-1 bg-white overflow-hidden transition-all duration-150 flex-shrink-0 flex items-center justify-center ${
                        selectedImage === img
                          ? "border-[#F25C05] ring-1 ring-[#F25C05] shadow-xs"
                          : "border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100"
                      }`}
                      aria-label={`Thumbnail ${idx + 1}`}
                    >
                      <img
                        src={img}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="relative flex-1 w-full aspect-square max-h-[480px] bg-white rounded-xl p-4 sm:p-6 border border-slate-100 flex items-center justify-center overflow-hidden group">
                <img
                  src={selectedImage || product.image}
                  alt={product.name}
                  className="w-full h-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                />

                {product.editorBadge && (
                  <div className="absolute top-3 left-3 z-10 bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs">
                    {product.editorBadge}
                  </div>
                )}

                <button
                  onClick={handleShare}
                  className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-white text-slate-600 hover:text-slate-900 rounded-full border border-slate-200 shadow-2xs transition"
                  title="Share review"
                  aria-label="Share review"
                >
                  <ShareIcon className="w-4 h-4" />
                </button>
                {isCopied && (
                  <div className="absolute top-12 right-3 bg-slate-900 text-white text-[11px] px-2 py-1 rounded shadow-md">
                    Link copied!
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (40% on desktop, sticky): Yearnit Editorial Verdict Card */}
          <aside ref={verdictCardRef} className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
              {/* Verdict Header + Score */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F25C05]">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#F25C05] text-white text-[9px] font-black">
                      Y
                    </span>
                    <span>Yearnit Verdict</span>
                  </span>
                  {verdictLineText && (
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-950 leading-snug">
                      {verdictLineText}
                    </h2>
                  )}
                </div>

                {yearnitScore !== null && (
                  <div className="flex-shrink-0 rounded-2xl bg-slate-950 text-white px-3.5 py-2 text-center shadow-xs">
                    <div className="text-xl sm:text-2xl font-black leading-none text-[#FF8A00]">
                      {yearnitScore.toFixed(1)}
                    </div>
                    <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider mt-0.5">
                      / 10
                    </div>
                  </div>
                )}
              </div>

              {/* Best For & Skip If (one line each, hidden if empty) */}
              {(bestForText || skipIfText) && (
                <div className="space-y-2 text-xs sm:text-[13px]">
                  {bestForText && (
                    <div className="flex items-start gap-2 bg-emerald-50/70 border border-emerald-200/60 rounded-xl px-3 py-2">
                      <CheckCircleIcon className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <p className="text-slate-800 leading-snug m-0">
                        <strong className="text-emerald-900">Best for:</strong> {bestForText}
                      </p>
                    </div>
                  )}

                  {skipIfText && (
                    <div className="flex items-start gap-2 bg-amber-50/70 border border-amber-200/60 rounded-xl px-3 py-2">
                      <ExclamationTriangleIcon className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-slate-800 leading-snug m-0">
                        <strong className="text-amber-900">Skip if:</strong> {skipIfText}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Unified Price Block (hidden if no price) */}
              {pricing.formattedPrice && (
                <div className="pt-1 pb-2 border-t border-slate-100">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
                      {pricing.formattedPrice}
                    </span>
                    {pricing.formattedMrp && (
                      <span className="text-sm text-slate-400 line-through">
                        {pricing.formattedMrp}
                      </span>
                    )}
                    {pricing.discountPercent && (
                      <span className="text-xs font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                        {pricing.discountPercent}% off
                      </span>
                    )}
                  </div>
                  {pricing.formattedSavings && (
                    <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                      You save {pricing.formattedSavings} off MRP
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Price as of {priceAsOf} on Amazon.in. Prices may change.
                  </p>
                </div>
              )}

              {/* Primary & Secondary CTAs */}
              <div className="space-y-2.5">
                <a
                  href={affiliateUrl}
                  target="_blank"
                  rel="sponsored nofollow noopener"
                  onClick={handleCheckPrice}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#FFD814] hover:bg-[#F7CA00] active:bg-[#F2BC00] text-slate-950 font-extrabold text-sm rounded-xl shadow-xs hover:shadow-sm transition no-underline border border-[#FCD200]"
                >
                  <span>Check price on Amazon ↗</span>
                </a>

                <p className="text-[11px] text-center text-slate-500 font-medium">
                  Opens Amazon.in · Same price, no extra cost to you
                </p>

                {pricing.currentPrice !== null && (
                  <button
                    type="button"
                    onClick={handleOpenAlert}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs sm:text-sm rounded-xl border border-slate-200 transition"
                  >
                    <BellAlertIcon className="w-4 h-4 text-[#F25C05]" />
                    <span>Set price-drop alert</span>
                  </button>
                )}
              </div>

              {/* Affiliate Disclosure Link */}
              <div className="pt-3 border-t border-slate-100 text-center">
                <Link
                  to="/affiliate-disclosure"
                  className="text-[11px] text-slate-500 hover:text-[#007185] hover:underline"
                >
                  As an Amazon Associate, Yearnit earns from qualifying purchases.
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* 4. Editorial Overview & Key Highlights */}
        {(product.summary || highlightBullets.length > 0) && (
          <section className="bg-white rounded-2xl p-5 sm:p-7 shadow-xs border border-slate-200/90 mb-8 space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-950">
              Editorial Summary &amp; Key Highlights
            </h2>
            {product.summary && (
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {product.summary}
              </p>
            )}
            {highlightBullets.length > 0 && (
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-disc pl-5">
                {highlightBullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* 5. Price-History Section (Clean chart + existing alert modal) */}
        <PriceHistoryTracker product={product} openAlertTrigger={alertTrigger} />

        {/* 6. Technical Specifications Table */}
        {product.specs && Object.keys(product.specs).length > 0 && (
          <section className="bg-white rounded-2xl p-5 sm:p-7 shadow-xs border border-slate-200/90 mb-8">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <h2 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                <SparklesIcon className="w-5 h-5 text-[#F25C05]" />
                <span>Technical Details &amp; Specifications</span>
              </h2>
              <span className="text-xs text-slate-500">Manufacturer Specifications</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-0 text-xs sm:text-sm">
              {Object.entries(product.specs).map(([key, value], idx) => (
                <div
                  key={key}
                  className={`flex justify-between py-2.5 px-3 rounded-lg ${
                    idx % 2 === 0 ? "bg-slate-50/70" : "bg-white"
                  } border-b border-slate-100`}
                >
                  <span className="text-slate-600 font-medium">{key}</span>
                  <span className="text-slate-950 font-semibold text-right max-w-[60%]">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7. Pros & Cons Tradeoff Analysis */}
        {(product.pros || product.cons) && (
          <section className="bg-white rounded-2xl p-5 sm:p-7 shadow-xs border border-slate-200/90 mb-8">
            <div className="pb-3 mb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-950">
                  Pros &amp; Cons Breakdown
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Independent assessment of strengths and limitations by {author.name}.
                </p>
              </div>
              <Link
                to="/how-we-test"
                className="text-xs font-semibold text-[#007185] hover:underline"
              >
                Read our testing methodology →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {product.pros && product.pros.length > 0 && (
                <div className="bg-emerald-50/60 rounded-xl p-4 sm:p-5 border border-emerald-200/70">
                  <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                    <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
                    <span>Strengths</span>
                  </h3>
                  <ul className="space-y-2 text-xs sm:text-[13px] text-slate-800">
                    {product.pros.map((pro, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{pro}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {product.cons && product.cons.length > 0 && (
                <div className="bg-amber-50/60 rounded-xl p-4 sm:p-5 border border-amber-200/70">
                  <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                    <ExclamationTriangleIcon className="w-4 h-4 text-amber-600" />
                    <span>Tradeoffs to Keep in Mind</span>
                  </h3>
                  <ul className="space-y-2 text-xs sm:text-[13px] text-slate-800">
                    {product.cons.map((con, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-600 font-bold">•</span>
                        <span>{con}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 8. Yearnit Buyer Feedback Summary */}
        {product.buyerFeedbackSummary && (
          <section className="bg-white rounded-2xl p-5 sm:p-7 shadow-xs border border-slate-200/90 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                  <ChatBubbleLeftRightIcon className="w-5 h-5 text-[#F25C05]" />
                  <span>What Long-Term Buyers Say</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Original Yearnit synthesis of recurring post-purchase owner themes.
                </p>
              </div>
              <a
                href={affiliateUrl}
                target="_blank"
                rel="sponsored nofollow noopener"
                className="text-xs font-bold text-[#007185] hover:underline inline-flex items-center gap-1"
              >
                <span>Check price on Amazon</span>
                <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-5">
              {product.buyerFeedbackSummary.overview}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {product.buyerFeedbackSummary.praisedFor.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                    Frequently Praised
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {product.buyerFeedbackSummary.praisedFor.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {product.buyerFeedbackSummary.commonComplaints.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                    Common Buyer Caveats
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                    {product.buyerFeedbackSummary.commonComplaints.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 9. Related Reviewed Products */}
        {relatedProducts.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-950">
                  More Reviewed Picks in {product.category || "This Category"}
                </h2>
                <p className="text-xs text-slate-500">
                  Compare alternatives before checking live prices on Amazon.in
                </p>
              </div>
              <Link
                to="/#featured-catalog"
                className="text-xs font-semibold text-[#007185] hover:underline"
              >
                View all reviewed products ›
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* =========================================================================
          STICKY BOTTOM BAR:
          Always visible on mobile (<640px), and visible on desktop when scrolled past Verdict Card
         ========================================================================= */}
      <div
        className={`fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-40 shadow-2xl pb-safe transition-transform duration-200 ${
          isPastVerdict ? "translate-y-0" : "translate-y-0 sm:translate-y-full sm:pointer-events-none"
        }`}
      >
        <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3 min-w-0 flex-1">
            <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              {product.name}
            </span>
            {pricing.formattedPrice && (
              <div className="flex items-baseline gap-1.5 flex-shrink-0 flex-wrap">
                <span className="text-sm sm:text-base font-black text-slate-950">
                  {pricing.formattedPrice}
                </span>
                <span className="text-[10px] sm:text-[11px] text-slate-500">
                  Price as of {priceAsOf}
                </span>
              </div>
            )}
          </div>

          <a
            href={affiliateUrl}
            target="_blank"
            rel="sponsored nofollow noopener"
            onClick={handleCheckPrice}
            className="flex-shrink-0 inline-flex items-center justify-center gap-1.5 py-2 sm:py-2.5 px-4 sm:px-5 bg-[#FFD814] hover:bg-[#F7CA00] active:bg-[#F2BC00] text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs no-underline border border-[#FCD200]"
          >
            <span>Check price on Amazon</span>
            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 flex-shrink-0" />
          </a>
        </div>
      </div>

      <Footer />
    </div>
  );
}
