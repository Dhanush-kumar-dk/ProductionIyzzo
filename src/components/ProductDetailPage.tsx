import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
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
} from "../data/products";
import type { Product } from "../data/products";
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

/* ───────────────────────── Shared helpers ───────────────────────── */

const SITE_URL = "https://yearnit.in";
const DEFAULT_CATEGORY = "Everyday Essentials";
const AMAZON_CTA_CLASS =
  "bg-[#FFD814] hover:bg-[#F7CA00] active:bg-[#F2BC00] text-slate-950 font-extrabold rounded-xl shadow-xs no-underline border border-[#FCD200]";
const STAR_PATH =
  "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

const positive = (n: unknown): n is number => typeof n === "number" && n > 0;
const cleanList = (items?: string[]) => (items ?? []).map((s) => s.trim()).filter(Boolean);

function trackCheckPrice(product: Product) {
  try {
    metaEvents.initiateCheckout({
      content_ids: [product.id],
      content_name: product.name,
      content_category: product.category || DEFAULT_CATEGORY,
      content_type: "product",
      num_items: 1,
      value: parsePriceValue(product.price),
      currency: "INR",
    });
  } catch (err) {
    console.warn("Tracking failed:", err); // never block the outbound click
  }
}

/** Synchronous lookup: local catalog first, then the product passed via router state. */
function resolveSync(key: string, stateProduct: Product | null): Product | null {
  if (!key) return stateProduct;
  return getProductById(key) ?? stateProduct;
}

/* ───────────────────────── Page shell (was copy-pasted 3 times) ───────────────────────── */

function PageShell({ children }: { children: ReactNode }) {
  const [openLogIn, setOpenLogIn] = useState(false);
  return (
    <div className="min-h-screen bg-[#F7F9FA] flex flex-col font-poppins text-[#0F1111] selection:bg-orange-200">
      <TopBar openLogIn={() => setOpenLogIn(true)} />
      {openLogIn && (
        <div className="fixed inset-0 backdrop-blur-sm bg-zinc-900/60 z-50 flex items-center justify-center p-3 sm:p-4">
          <LogIn onClose={() => setOpenLogIn(false)} />
        </div>
      )}
      {children}
      <Footer />
    </div>
  );
}

/* ───────────────────────── Data / routing container ───────────────────────── */

export default function ProductDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const stateProduct = (location.state as { product?: Product } | null)?.product ?? null;

  // `key` records which route id this product was resolved for. That way we never
  // treat the previous product as the current one for a render (which used to
  // trigger a canonical redirect back to the OLD product's URL on navigation).
  const [resolved, setResolved] = useState<{ key: string; product: Product | null }>(() => ({
    key: id,
    product: resolveSync(id, stateProduct),
  }));
  const [catalogVersion, setCatalogVersion] = useState(0);

  // New route id: resolve synchronously during render when possible (no spinner flash).
  if (resolved.key !== id) {
    const sync = resolveSync(id, stateProduct);
    if (sync) setResolved({ key: id, product: sync });
  }
  const isResolved = resolved.key === id;
  const product = isResolved ? resolved.product : null;

  // Fallback: fetch from the backend (shared links / fresh browsers).
  useEffect(() => {
    if (resolved.key === id) return;
    let cancelled = false;
    getProductByIdAsync(id)
      .then((found) => !cancelled && setResolved({ key: id, product: found ?? null }))
      .catch((err) => {
        console.warn("Failed to load product:", err);
        if (!cancelled) setResolved({ key: id, product: null });
      });
    return () => {
      cancelled = true;
    };
  }, [id, resolved.key]);

  // Catalog refreshed elsewhere: pick up fresher product data and related products.
  useEffect(() => {
    const onCatalogUpdated = () => {
      setCatalogVersion((v) => v + 1);
      const fresh = id ? getProductById(id) : undefined;
      if (fresh) setResolved({ key: id, product: fresh });
    };
    window.addEventListener("catalogUpdated", onCatalogUpdated);
    return () => window.removeEventListener("catalogUpdated", onCatalogUpdated);
  }, [id]);

  // Scroll to top only when the product actually changes (not on URL canonicalisation).
  const productId = product?.id;
  useEffect(() => {
    if (productId) window.scrollTo(0, 0);
  }, [productId]);

  // Canonicalise legacy /product/:id or <slug>-<id> URLs to /product/<slug>.
  const canonicalPath = product ? getProductPath(product) : null;
  const { pathname, search, hash } = location;
  useEffect(() => {
    if (!product || !canonicalPath || pathname === canonicalPath) return;
    navigate(`${canonicalPath}${search}${hash}`, { replace: true, state: { product } });
  }, [product, canonicalPath, pathname, search, hash, navigate]);

  // One shell for every state, so TopBar/Footer stay mounted between products.
  return (
    <PageShell>
      {!isResolved ? (
        <main className="flex-1 flex flex-col items-center justify-center gap-3 py-24" aria-busy="true">
          <div className="w-10 h-10 border-4 border-[#F25C05] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-500 font-medium">Loading review…</p>
        </main>
      ) : !product ? (
        <NotFound onHome={() => navigate("/")} />
      ) : (
        <ProductView
          key={product.id} // fresh gallery/share state per product
          product={product}
          isCanonical={pathname === canonicalPath}
          catalogVersion={catalogVersion}
        />
      )}
    </PageShell>
  );
}

function NotFound({ onHome }: { onHome: () => void }) {
  useEffect(() => {
    document.title = "Product Review Not Found — Yearnit";
  }, []);
  return (
    <main className="flex-1 max-w-4xl mx-auto px-4 py-16 text-center text-gray-900">
      <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Product Review Not Found</h1>
        <p className="text-sm text-gray-600 mb-6">The product you are looking for may have been updated or moved.</p>
        <button
          onClick={onHome}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#F25C05] hover:bg-[#d94f00] text-white font-bold text-xs rounded-xl shadow-sm transition"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          <span>Back to Yearnit Home</span>
        </button>
      </div>
    </main>
  );
}

/* ───────────────────────── Product view ───────────────────────── */

interface ProductViewProps {
  product: Product;
  isCanonical: boolean;
  catalogVersion: number;
}

function ProductView({ product, isCanonical, catalogVersion }: ProductViewProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const verdictCardRef = useRef<HTMLElement | null>(null);
  const viewTrackedRef = useRef(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [selectedImage, setSelectedImage] = useState(product.image);
  const [isCopied, setIsCopied] = useState(false);
  const [alertTrigger, setAlertTrigger] = useState(0);
  const [isPastVerdict, setIsPastVerdict] = useState(false);

  /* Derived data - computed once per product instead of on every render */
  const affiliateUrl = useMemo(() => buildAffiliateUrl(product.url), [product.url]);
  const pricing = useMemo(() => calculateProductPricing(product.price, product.mrp), [product.price, product.mrp]);
  const relatedProducts = useMemo(
    () => getRelatedProducts(product.id, product.category, 4),
    // catalogVersion: recompute when the catalog refreshes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product.id, product.category, catalogVersion]
  );
  const author = useMemo(
    () => (product.reviewedBy ? getAuthorById(product.reviewedBy) : getAuthorForCategory(product.category)),
    [product.reviewedBy, product.category]
  );
  const galleryImages = useMemo(
    () => Array.from(new Set(cleanList([product.image, product.image1, product.image2, ...(product.additionalImages ?? [])].filter(Boolean) as string[]))),
    [product.image, product.image1, product.image2, product.additionalImages]
  );
  const highlightBullets = useMemo(() => {
    const fromDetail = cleanList(product.shortDetail?.split("•"));
    return fromDetail.length > 0 ? fromDetail : cleanList(product.pros);
  }, [product.shortDetail, product.pros]);

  const pros = useMemo(() => cleanList(product.pros), [product.pros]);
  const cons = useMemo(() => cleanList(product.cons), [product.cons]);
  const specs = product.specs ? Object.entries(product.specs) : [];
  const feedback = product.buyerFeedbackSummary;

  const rating = positive(product.rating) && positive(product.ratingCount) ? product.rating : null;
  const ratingCount = rating !== null ? (product.ratingCount as number) : null;
  const yearnitScore = positive(product.yearnitScore) ? product.yearnitScore : null;
  const bestForText = product.bestFor?.trim() || product.whoItsFor?.trim() || "";
  const skipIfText = product.skipIf?.trim() || "";
  const verdictLineText = product.verdictLine?.trim() || "";
  const lastUpdated = product.lastUpdated || DEFAULT_LAST_UPDATED;
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;
  const activeImage = galleryImages.includes(selectedImage) ? selectedImage : product.image;

  /* Meta Pixel ViewContent - once per product, only on the canonical URL */
  useEffect(() => {
    if (!isCanonical || viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    try {
      metaEvents.viewContent({
        content_ids: [product.id],
        content_name: product.name,
        content_category: product.category || DEFAULT_CATEGORY,
        content_type: "product",
        value: parsePriceValue(product.price),
        currency: "INR",
      });
    } catch (err) {
      console.warn("Tracking failed:", err);
    }
  }, [isCanonical, product]);

  /* SEO + structured data */
  useEffect(() => {
    const canonicalUrl = getProductCanonicalUrl(product);
    const brand = (product as Product & { brand?: string }).brand?.trim();

    const productJsonLd: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      image: galleryImages.slice(0, 3),
      description:
        product.summary ||
        product.shortDetail ||
        `Independent editorial review, specifications, pros, and cons for ${product.name}.`,
      sku: product.id,
      ...(brand ? { brand: { "@type": "Brand", name: brand } } : {}),
    };

    if (pricing.currentPrice !== null) {
      productJsonLd.offers = {
        "@type": "Offer",
        url: canonicalUrl,
        priceCurrency: "INR",
        price: String(pricing.currentPrice),
        itemCondition: "https://schema.org/NewCondition",
      };
    }

    // Our own editorial review (allowed). Amazon's star rating is NOT marked up as
    // aggregateRating: Google's rules forbid marking up ratings collected on other sites.
    if (yearnitScore !== null) {
      productJsonLd.review = {
        "@type": "Review",
        author: { "@type": "Person", name: author.name },
        reviewRating: { "@type": "Rating", ratingValue: yearnitScore, bestRating: 10, worstRating: 0 },
        ...(verdictLineText ? { reviewBody: verdictLineText } : {}),
      };
    }

    const breadcrumbsJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: product.name, item: canonicalUrl },
      ],
    };

    updateSEO({
      title: `${product.name} — Yearnit Editorial Review & Price History`,
      description: `Independent Yearnit verdict, specs, pros, cons, and price history for ${product.name}. ${verdictLineText || product.summary || ""
        }`.trim(),
      image: product.image,
      url: canonicalUrl,
      type: "product",
      keywords: [
        product.name,
        `${product.name} review`,
        `${product.name} price history`,
        product.category || "Tech Review",
        "India Review",
        "Buyer Guide",
      ],
      jsonLd: [productJsonLd, breadcrumbsJsonLd],
    });
  }, [product, galleryImages, pricing.currentPrice, yearnitScore, verdictLineText, author.name]);

  /* Desktop sticky bar appears once the verdict card has scrolled past */
  useEffect(() => {
    const el = verdictCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsPastVerdict(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const handleShare = useCallback(async () => {
    const shareUrl = getProductCanonicalUrl(product, window.location.origin);
    if (navigator.share) {
      navigator.share({ title: product.name, url: shareUrl }).catch(() => { });
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setIsCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setIsCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", shareUrl); // clipboard blocked (e.g. non-HTTPS)
    }
  }, [product]);

  const handleCheckPrice = () => trackCheckPrice(product);

  const handleOpenAlert = () => {
    setAlertTrigger((n) => n + 1);
    document.getElementById("price-history")?.scrollIntoView({ behavior: "smooth" });
  };

  // Shared links land with no in-site history; "Back" should not leave Yearnit.
  const handleBack = () => (location.key === "default" ? navigate("/") : navigate(-1));

  return (
    <>
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24">
        {/* 1. Breadcrumbs */}
        <div className="flex items-center justify-between text-xs text-slate-500 mb-4 pb-2 border-b border-slate-200/80 gap-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 overflow-x-auto scrollbar-none whitespace-nowrap min-w-0 pr-2">
            <Link to="/" className="text-[#007185] hover:underline font-medium">
              Home
            </Link>
            <span className="text-slate-400" aria-hidden="true">›</span>
            {product.category && (
              <>
                <Link to="/#featured-catalog" className="text-[#007185] hover:underline font-medium">
                  {product.category}
                </Link>
                <span className="text-slate-400" aria-hidden="true">›</span>
              </>
            )}
            <span className="text-slate-700 font-normal truncate max-w-xs sm:max-w-md" aria-current="page">
              {product.name}
            </span>
          </nav>

          <button
            onClick={handleBack}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white px-2.5 py-1 rounded-md border border-slate-300 shadow-2xs hover:bg-slate-50 transition flex-shrink-0"
            aria-label="Go back"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Back</span>
          </button>
        </div>

        {/* 2. Title, byline, rating */}
        <header className="mb-5 space-y-2.5">
          {product.category && (
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#F25C05] bg-orange-50 border border-orange-200/80 px-2.5 py-0.5 rounded-full">
              {product.category}
            </span>
          )}

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-950 leading-snug break-words">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
            <Link to="/authors" className="inline-flex items-center gap-2 font-bold text-slate-900 hover:text-[#F25C05] no-underline">
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#F25C05] to-[#FF8A00] text-white text-[10px] font-black flex items-center justify-center">
                {author.initials}
              </span>
              <span>Reviewed by {author.name}</span>
            </Link>
            <Dot />
            <span>{author.role}</span>
            <Dot />
            <span className="inline-flex items-center gap-1 text-slate-500">
              <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
              <span>Updated {lastUpdated}</span>
            </span>
            <Dot />
            <Link to="/how-we-test" className="inline-flex items-center gap-1 font-semibold text-[#007185] hover:underline">
              <BeakerIcon className="w-3.5 h-3.5" />
              <span>How we test</span>
            </Link>

            {rating !== null && ratingCount !== null && (
              <>
                <Dot />
                <div className="inline-flex items-center gap-1.5">
                  <Stars rating={rating} label={`Rated ${rating.toFixed(1)} out of 5 from ${ratingCount} ratings`} />
                  <span aria-hidden="true" className="font-bold text-slate-900">{rating.toFixed(1)}</span>
                  <span aria-hidden="true" className="text-slate-500">({ratingCount.toLocaleString("en-IN")} ratings)</span>
                </div>
              </>
            )}
          </div>
        </header>

        {/* 3. Gallery (60%) + verdict card (40%) */}
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 lg:gap-8 items-start mb-8">
          <div className="lg:col-span-6 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/90 shadow-xs">
            <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 items-start">
              {galleryImages.length > 1 && (
                <div className="flex sm:flex-col gap-2 overflow-x-auto sm:overflow-y-auto max-h-[460px] pb-1 sm:pb-0 scrollbar-thin flex-shrink-0 w-full sm:w-16">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={img}
                      onClick={() => setSelectedImage(img)}
                      onMouseEnter={() => setSelectedImage(img)}
                      aria-label={`Show image ${idx + 1} of ${galleryImages.length}`}
                      aria-pressed={activeImage === img}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg border-2 p-1 bg-white overflow-hidden transition-all duration-150 flex-shrink-0 flex items-center justify-center ${activeImage === img
                          ? "border-[#F25C05] ring-1 ring-[#F25C05] shadow-xs"
                          : "border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100"
                        }`}
                    >
                      <img src={img} alt="" loading="lazy" decoding="async" className="w-full h-full object-contain mix-blend-multiply" />
                    </button>
                  ))}
                </div>
              )}

              <div className="relative flex-1 w-full aspect-square max-h-[480px] bg-white rounded-xl p-4 sm:p-6 border border-slate-100 flex items-center justify-center overflow-hidden group">
                {/* Main image is the page's LCP element: load it eagerly with high priority */}
                <img
                  src={activeImage}
                  alt={product.name}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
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
                <div role="status" aria-live="polite">
                  {isCopied && (
                    <div className="absolute top-12 right-3 bg-slate-900 text-white text-[11px] px-2 py-1 rounded shadow-md">Link copied!</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <aside ref={verdictCardRef} className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F25C05]">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-[#F25C05] text-white text-[9px] font-black">Y</span>
                    <span>Yearnit Verdict</span>
                  </span>
                  {verdictLineText && <h2 className="text-base sm:text-lg font-extrabold text-slate-950 leading-snug">{verdictLineText}</h2>}
                </div>

                {yearnitScore !== null && (
                  <div className="flex-shrink-0 rounded-2xl bg-slate-950 text-white px-3.5 py-2 text-center shadow-xs" aria-label={`Yearnit score ${yearnitScore.toFixed(1)} out of 10`}>
                    <div aria-hidden="true" className="text-xl sm:text-2xl font-black leading-none text-[#FF8A00]">{yearnitScore.toFixed(1)}</div>
                    <div aria-hidden="true" className="text-[10px] font-bold text-slate-300 uppercase tracking-wider mt-0.5">/ 10</div>
                  </div>
                )}
              </div>

              {(bestForText || skipIfText) && (
                <div className="space-y-2 text-xs sm:text-[13px]">
                  {bestForText && (
                    <Callout tone="good" label="Best for:">
                      {bestForText}
                    </Callout>
                  )}
                  {skipIfText && (
                    <Callout tone="warn" label="Skip if:">
                      {skipIfText}
                    </Callout>
                  )}
                </div>
              )}

              {pricing.formattedPrice && (
                <div className="pt-1 pb-2 border-t border-slate-100">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">{pricing.formattedPrice}</span>
                    {pricing.formattedMrp && (
                      <span className="text-sm text-slate-400 line-through">
                        <span className="sr-only">MRP </span>
                        {pricing.formattedMrp}
                      </span>
                    )}
                    {pricing.discountPercent && (
                      <span className="text-xs font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">{pricing.discountPercent}% off</span>
                    )}
                  </div>
                  {pricing.formattedSavings && <p className="text-xs font-semibold text-emerald-700 mt-0.5">You save {pricing.formattedSavings} off MRP</p>}
                  <p className="text-[11px] text-slate-500 mt-1.5">Price as of {priceAsOf} on Amazon.in. Prices may change.</p>
                </div>
              )}

              <div className="space-y-2.5">
                <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm hover:shadow-sm transition ${AMAZON_CTA_CLASS}`}>
                  <span>Check price on Amazon</span>
                  <ArrowTopRightOnSquareIcon className="w-4 h-4 flex-shrink-0" />
                </AmazonLink>

                <p className="text-[11px] text-center text-slate-500 font-medium">Opens Amazon.in · Same price, no extra cost to you</p>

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

              <div className="pt-3 border-t border-slate-100 text-center">
                <Link to="/affiliate-disclosure" className="text-[11px] text-slate-500 hover:text-[#007185] hover:underline">
                  As an Amazon Associate, Yearnit earns from qualifying purchases.
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* 4. Editorial summary */}
        {(product.summary || highlightBullets.length > 0) && (
          <Section>
            <h2 className="text-base sm:text-lg font-bold text-slate-950 mb-4">Editorial Summary &amp; Key Highlights</h2>
            {product.summary && <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-4">{product.summary}</p>}
            {highlightBullets.length > 0 && (
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed list-disc pl-5">
                {highlightBullets.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </Section>
        )}

        {/* 5. Price history */}
        <PriceHistoryTracker product={product} openAlertTrigger={alertTrigger} />

        {/* 6. Specifications */}
        {specs.length > 0 && (
          <Section>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
              <h2 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                <SparklesIcon className="w-5 h-5 text-[#F25C05]" />
                <span>Technical Details &amp; Specifications</span>
              </h2>
              <span className="text-xs text-slate-500">Manufacturer Specifications</span>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 text-xs sm:text-sm">
              {specs.map(([key, value], idx) => (
                <div key={key} className={`flex justify-between gap-3 py-2.5 px-3 rounded-lg border-b border-slate-100 ${idx % 2 === 0 ? "bg-slate-50/70" : "bg-white"}`}>
                  <dt className="text-slate-600 font-medium">{key}</dt>
                  <dd className="text-slate-950 font-semibold text-right max-w-[60%] m-0">{value}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}

        {/* 7. Pros & cons (hidden when both lists are empty - previously an empty array still showed the box) */}
        {(pros.length > 0 || cons.length > 0) && (
          <Section>
            <div className="pb-3 mb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-950">Pros &amp; Cons Breakdown</h2>
                <p className="text-xs text-slate-500 mt-0.5">Independent assessment of strengths and limitations by {author.name}.</p>
              </div>
              <Link to="/how-we-test" className="text-xs font-semibold text-[#007185] hover:underline">
                Read our testing methodology →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {pros.length > 0 && <BulletBox tone="good" title="Strengths" items={pros} />}
              {cons.length > 0 && <BulletBox tone="warn" title="Tradeoffs to Keep in Mind" items={cons} />}
            </div>
          </Section>
        )}

        {/* 8. Buyer feedback */}
        {feedback && (
          <Section>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-950 flex items-center gap-2">
                  <ChatBubbleLeftRightIcon className="w-5 h-5 text-[#F25C05]" />
                  <span>What Long-Term Buyers Say</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Original Yearnit synthesis of recurring post-purchase owner themes.</p>
              </div>
              {/* This link was the only Amazon CTA without click tracking */}
              <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className="text-xs font-bold text-[#007185] hover:underline inline-flex items-center gap-1">
                <span>Check price on Amazon</span>
                <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
              </AmazonLink>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-5">{feedback.overview}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedback.praisedFor.length > 0 && <PlainList title="Frequently Praised" items={feedback.praisedFor} />}
              {feedback.commonComplaints.length > 0 && <PlainList title="Common Buyer Caveats" items={feedback.commonComplaints} />}
            </div>
          </Section>
        )}

        {/* 9. Related products */}
        {relatedProducts.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-950">More Reviewed Picks in {product.category || "This Category"}</h2>
                <p className="text-xs text-slate-500">Compare alternatives before checking live prices on Amazon.in</p>
              </div>
              <Link to="/#featured-catalog" className="text-xs font-semibold text-[#007185] hover:underline">
                View all reviewed products ›
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Sticky bottom bar: always on mobile; on desktop once past the verdict card.
          `invisible` (not just translate) keeps hidden links out of the keyboard tab order. */}
      <div
        className={`fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-40 shadow-2xl pb-safe transition-[transform,visibility] duration-200 ${isPastVerdict ? "translate-y-0" : "sm:translate-y-full sm:invisible"
          }`}
      >
        <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3 min-w-0 flex-1">
            <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">{product.name}</span>
            {pricing.formattedPrice && (
              <div className="flex items-baseline gap-1.5 flex-shrink-0 flex-wrap">
                <span className="text-sm sm:text-base font-black text-slate-950">{pricing.formattedPrice}</span>
                <span className="text-[10px] sm:text-[11px] text-slate-500">Price as of {priceAsOf}</span>
              </div>
            )}
          </div>
          <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`flex-shrink-0 inline-flex items-center justify-center gap-1.5 py-2 sm:py-2.5 px-4 sm:px-5 text-xs sm:text-sm ${AMAZON_CTA_CLASS}`}>
            <span>Check price on Amazon</span>
            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 flex-shrink-0" />
          </AmazonLink>
        </div>
      </div>
    </>
  );
}

/* ───────────────────────── Small presentational pieces ───────────────────────── */

const Dot = () => (
  <span className="text-slate-400 hidden sm:inline" aria-hidden="true">
    •
  </span>
);

function Section({ children }: { children: ReactNode }) {
  return <section className="bg-white rounded-2xl p-5 sm:p-7 shadow-xs border border-slate-200/90 mb-8">{children}</section>;
}

function AmazonLink({ href, onClick, className, children }: { href: string; onClick: () => void; className: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="sponsored nofollow noopener" onClick={onClick} className={className}>
      {children}
      <span className="sr-only"> (opens Amazon.in in a new tab)</span>
    </a>
  );
}

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <div className="flex items-center" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg
          key={i}
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`w-3.5 h-3.5 ${i < Math.floor(rating) ? "fill-[#FFA41C]" : i < rating ? "fill-[#FFA41C]/60" : "fill-gray-200"}`}
        >
          <path d={STAR_PATH} />
        </svg>
      ))}
    </div>
  );
}

const TONES = {
  good: { box: "bg-emerald-50/70 border-emerald-200/60", icon: "text-emerald-600", label: "text-emerald-900", panel: "bg-emerald-50/60 border-emerald-200/70", head: "text-emerald-800", bullet: "text-emerald-600", Icon: CheckCircleIcon },
  warn: { box: "bg-amber-50/70 border-amber-200/60", icon: "text-amber-600", label: "text-amber-900", panel: "bg-amber-50/60 border-amber-200/70", head: "text-amber-800", bullet: "text-amber-600", Icon: ExclamationTriangleIcon },
} as const;

function Callout({ tone, label, children }: { tone: keyof typeof TONES; label: string; children: ReactNode }) {
  const t = TONES[tone];
  return (
    <div className={`flex items-start gap-2 border rounded-xl px-3 py-2 ${t.box}`}>
      <t.Icon className={`w-4 h-4 flex-shrink-0 mt-0.5 ${t.icon}`} />
      <p className="text-slate-800 leading-snug m-0">
        <strong className={t.label}>{label}</strong> {children}
      </p>
    </div>
  );
}

function BulletBox({ tone, title, items }: { tone: keyof typeof TONES; title: string; items: string[] }) {
  const t = TONES[tone];
  return (
    <div className={`rounded-xl p-4 sm:p-5 border ${t.panel}`}>
      <h3 className={`text-xs font-bold uppercase tracking-wider mb-2.5 flex items-center gap-1.5 ${t.head}`}>
        <t.Icon className={`w-4 h-4 ${t.icon}`} />
        <span>{title}</span>
      </h3>
      <ul className="space-y-2 text-xs sm:text-[13px] text-slate-800">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span className={`font-bold ${t.bullet}`} aria-hidden="true">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlainList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">{title}</h3>
      <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
}