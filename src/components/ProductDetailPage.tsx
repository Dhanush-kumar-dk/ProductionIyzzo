import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import SiteLayout from "./layout/SiteLayout";
import ProductCard from "./ProductCard";
import PriceHistoryTracker from "./PriceHistoryTracker";
import SaveButton from "./SaveButton";
import Stars from "./ui/Stars";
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
import { SITE_URL } from "../config/api";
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

const DEFAULT_CATEGORY = "Everyday Essentials";
const AMAZON_CTA_CLASS =
  "bg-amazon hover:bg-amazon-hover active:bg-amazon-active text-ink-950 font-extrabold rounded-xl shadow-xs border border-amazon-border";
const LINK_CLASS = "font-semibold text-brand-700 hover:underline underline-offset-2";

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

/* ───────────────────────── Data / routing container ───────────────────────── */

export default function ProductDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const stateProduct = (location.state as { product?: Product } | null)?.product ?? null;

  // `key` records which route id this product was resolved for, so the previous
  // product is never treated as the current one (which caused a canonical redirect
  // back to the OLD product's URL on navigation).
  const [resolved, setResolved] = useState<{ key: string; product: Product | null }>(() => ({
    key: id,
    product: resolveSync(id, stateProduct),
  }));
  const [catalogVersion, setCatalogVersion] = useState(0);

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

  useEffect(() => {
    const onCatalogUpdated = () => {
      setCatalogVersion((v) => v + 1);
      const fresh = id ? getProductById(id) : undefined;
      if (fresh) setResolved({ key: id, product: fresh });
    };
    window.addEventListener("catalogUpdated", onCatalogUpdated);
    return () => window.removeEventListener("catalogUpdated", onCatalogUpdated);
  }, [id]);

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

  return (
    <SiteLayout>
      {!isResolved ? (
        <ProductSkeleton />
      ) : !product ? (
        <ProductNotFound onHome={() => navigate("/")} />
      ) : (
        <ProductView key={product.id} product={product} isCanonical={pathname === canonicalPath} catalogVersion={catalogVersion} />
      )}
    </SiteLayout>
  );
}

/** Layout-shaped placeholder instead of a centred spinner, so the page doesn't jump when it loads. */
function ProductSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl animate-pulse px-4 py-6 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading review">
      <div className="mb-6 h-4 w-64 rounded bg-ink-100" />
      <div className="mb-3 h-8 w-3/4 rounded-lg bg-ink-100" />
      <div className="mb-8 h-4 w-1/2 rounded bg-ink-100" />
      <div className="grid gap-6 lg:grid-cols-10">
        <div className="aspect-square rounded-2xl bg-ink-100 lg:col-span-6 lg:aspect-[4/3]" />
        <div className="h-96 rounded-2xl bg-ink-100 lg:col-span-4" />
      </div>
    </div>
  );
}

function ProductNotFound({ onHome }: { onHome: () => void }) {
  useEffect(() => {
    document.title = "Review not found | Yearnit";
  }, []);
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="rounded-3xl border border-ink-100 bg-white p-8 shadow-card sm:p-12">
        <h1 className="mb-3 text-2xl font-bold text-ink-950">Review not found</h1>
        <p className="mb-6 text-sm text-ink-500">The product you’re looking for may have been updated or moved.</p>
        <button onClick={onHome} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700">
          <ArrowLeftIcon className="h-4 w-4" />
          Back to home
        </button>
      </div>
    </div>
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

  const affiliateUrl = useMemo(() => buildAffiliateUrl(product.url), [product.url]);
  const pricing = useMemo(() => calculateProductPricing(product.price, product.mrp), [product.price, product.mrp]);
  const relatedProducts = useMemo(
    () => getRelatedProducts(product.id, product.category, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- catalogVersion: recompute when the catalog refreshes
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
      description: product.summary || product.shortDetail || `Independent editorial review, specifications, pros, and cons for ${product.name}.`,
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

    // Our own editorial review is allowed. Amazon's star rating is NOT marked up as
    // aggregateRating: Google forbids marking up ratings collected on other sites.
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
      description: `Independent Yearnit verdict, specs, pros, cons, and price history for ${product.name}. ${verdictLineText || product.summary || ""}`.trim(),
      image: product.image,
      url: canonicalUrl,
      type: "product",
      keywords: [product.name, `${product.name} review`, `${product.name} price history`, product.category || "Tech Review", "India Review", "Buyer Guide"],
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
      navigator.share({ title: product.name, url: shareUrl }).catch(() => {});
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
      <div className="mx-auto w-full max-w-7xl px-4 py-4 pb-28 sm:px-6 sm:py-6 lg:px-8">
        {/* 1. Breadcrumbs */}
        <div className="mb-5 flex items-center justify-between gap-2 text-xs text-ink-500">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 overflow-x-auto whitespace-nowrap pr-2 scrollbar-none">
            <Link to="/" className={LINK_CLASS}>
              Home
            </Link>
            <span className="text-ink-300" aria-hidden="true">/</span>
            {product.category && (
              <>
                <Link to="/#featured-catalog" className={LINK_CLASS}>
                  {product.category}
                </Link>
                <span className="text-ink-300" aria-hidden="true">/</span>
              </>
            )}
            <span className="max-w-xs truncate text-ink-600 sm:max-w-md" aria-current="page">
              {product.name}
            </span>
          </nav>

          <button
            onClick={handleBack}
            className="inline-flex flex-shrink-0 items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-xs font-semibold text-ink-600 shadow-2xs transition hover:bg-ink-50 hover:text-ink-900"
            aria-label="Go back"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span className="hidden xs:inline">Back</span>
          </button>
        </div>

        {/* 2. Title, byline, rating */}
        <header className="mb-6 space-y-3">
          {product.category && (
            <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-700">{product.category}</span>
          )}

          <h1 className="break-words text-2xl font-extrabold leading-snug tracking-tight text-ink-950 lg:text-[34px]">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-600">
            <Link to="/authors" className="inline-flex items-center gap-2 font-bold text-ink-900 hover:text-brand-700">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-[10px] font-black text-white">{author.initials}</span>
              Reviewed by {author.name}
            </Link>
            <Dot />
            <span>{author.role}</span>
            <Dot />
            <span className="inline-flex items-center gap-1 text-ink-500">
              <ClockIcon className="h-3.5 w-3.5 text-ink-400" />
              Updated {lastUpdated}
            </span>
            <Dot />
            <Link to="/how-we-test" className={`inline-flex items-center gap-1 ${LINK_CLASS}`}>
              <BeakerIcon className="h-3.5 w-3.5" />
              How we test
            </Link>

            {rating !== null && ratingCount !== null && (
              <>
                <Dot />
                <div className="inline-flex items-center gap-1.5">
                  <Stars rating={rating} className="h-3.5 w-3.5" label={`Rated ${rating.toFixed(1)} out of 5 from ${ratingCount} Amazon ratings`} />
                  <span aria-hidden="true" className="font-bold text-ink-900">{rating.toFixed(1)}</span>
                  <span aria-hidden="true" className="text-ink-500">({ratingCount.toLocaleString("en-IN")} ratings)</span>
                </div>
              </>
            )}
          </div>
        </header>

        {/* 3. Gallery (60%) + verdict card (40%) */}
        <div className="mb-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-10 lg:gap-8">
          <div className="rounded-3xl border border-ink-100 bg-white p-4 shadow-card sm:p-6 lg:col-span-6">
            <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:gap-4">
              {galleryImages.length > 1 && (
                <div className="flex max-h-[460px] w-full flex-shrink-0 gap-2 overflow-x-auto pb-1 sm:w-16 sm:flex-col sm:overflow-y-auto sm:pb-0">
                  {galleryImages.map((img, idx) => (
                    <button
                      key={img}
                      onClick={() => setSelectedImage(img)}
                      onMouseEnter={() => setSelectedImage(img)}
                      aria-label={`Show image ${idx + 1} of ${galleryImages.length}`}
                      aria-pressed={activeImage === img}
                      className={`flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-white p-1 transition sm:h-16 sm:w-16 ${
                        activeImage === img ? "border-brand-500 shadow-xs" : "border-ink-100 opacity-80 hover:border-ink-300 hover:opacity-100"
                      }`}
                    >
                      <img src={img} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain mix-blend-multiply" />
                    </button>
                  ))}
                </div>
              )}

              <div className="group relative flex aspect-square max-h-[480px] w-full flex-1 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-ink-50 to-white p-4 sm:p-6">
                {/* Main image is the page's LCP element: load it eagerly with high priority */}
                <img
                  src={activeImage}
                  alt={product.name}
                  loading="eager"
                  {...{ fetchpriority: "high" } /* React 18 only passes the lowercase attribute through */}
                  decoding="async"
                  className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                />

                {product.editorBadge && (
                  <div className="absolute left-3 top-3 z-10 rounded-full bg-ink-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
                    {product.editorBadge}
                  </div>
                )}

                <button
                  onClick={handleShare}
                  className="absolute right-3 top-3 rounded-full border border-ink-100 bg-white/90 p-2 text-ink-600 shadow-2xs transition hover:bg-white hover:text-ink-900"
                  title="Share review"
                  aria-label="Share review"
                >
                  <ShareIcon className="h-4 w-4" />
                </button>
                <div role="status" aria-live="polite">
                  {isCopied && <div className="absolute right-3 top-12 rounded bg-ink-900 px-2 py-1 text-[11px] text-white shadow-md">Link copied!</div>}
                </div>
              </div>
            </div>
          </div>

          <aside ref={verdictCardRef} className="lg:sticky lg:top-32 lg:col-span-4">
            <div className="space-y-4 rounded-3xl border border-ink-100 bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-3 border-b border-ink-100 pb-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600">Yearnit verdict</span>
                  {verdictLineText && <h2 className="text-base font-extrabold leading-snug text-ink-950 sm:text-lg">{verdictLineText}</h2>}
                </div>

                {yearnitScore !== null && (
                  <div className="flex-shrink-0 rounded-2xl bg-ink-950 px-3.5 py-2 text-center shadow-xs" aria-label={`Yearnit score ${yearnitScore.toFixed(1)} out of 10`}>
                    <div aria-hidden="true" className="text-2xl font-black leading-none text-amber-300">{yearnitScore.toFixed(1)}</div>
                    <div aria-hidden="true" className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-300">/ 10</div>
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
                <div className="border-t border-ink-100 pb-1 pt-3">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-3xl font-black tracking-tight text-ink-950">{pricing.formattedPrice}</span>
                    {pricing.formattedMrp && (
                      <span className="text-sm text-ink-400 line-through">
                        <span className="sr-only">MRP </span>
                        {pricing.formattedMrp}
                      </span>
                    )}
                    {pricing.discountPercent && <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-extrabold text-emerald-800">{pricing.discountPercent}% off</span>}
                  </div>
                  {pricing.formattedSavings && <p className="mt-0.5 text-xs font-semibold text-emerald-700">You save {pricing.formattedSavings} off MRP</p>}
                  <p className="mt-1.5 text-[11px] text-ink-500">Price as of {priceAsOf} on Amazon.in. Prices may change.</p>
                </div>
              )}

              <div className="space-y-2.5">
                <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`inline-flex w-full items-center justify-center gap-2 px-4 py-3.5 text-sm transition hover:shadow-sm ${AMAZON_CTA_CLASS}`}>
                  <span>Check price on Amazon</span>
                  <ArrowTopRightOnSquareIcon className="h-4 w-4 flex-shrink-0" />
                </AmazonLink>

                <p className="text-center text-[11px] font-medium text-ink-500">Opens Amazon.in · Same price, no extra cost to you</p>

                <div className="grid grid-cols-2 gap-2">
                  <SaveButton product={product} variant="pill" />
                  {pricing.currentPrice !== null && (
                    <button
                      type="button"
                      onClick={handleOpenAlert}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-xs font-bold text-ink-800 transition hover:border-ink-300 hover:bg-ink-50 sm:text-sm"
                    >
                      <BellAlertIcon className="h-4 w-4 text-brand-600" />
                      Price alert
                    </button>
                  )}
                </div>
              </div>

              <div className="border-t border-ink-100 pt-3 text-center">
                <Link to="/affiliate-disclosure" className="text-[11px] text-ink-500 hover:text-brand-700 hover:underline">
                  As an Amazon Associate, Yearnit earns from qualifying purchases.
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* 4. Editorial summary */}
        {(product.summary || highlightBullets.length > 0) && (
          <Section>
            <h2 className="mb-4 text-lg font-bold text-ink-950">Editorial summary &amp; key highlights</h2>
            {product.summary && <p className="mb-4 text-sm leading-relaxed text-ink-700">{product.summary}</p>}
            {highlightBullets.length > 0 && (
              <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-700 marker:text-brand-400">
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
            <div className="mb-4 flex items-center justify-between border-b border-ink-100 pb-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink-950">
                <SparklesIcon className="h-5 w-5 text-brand-500" />
                Specifications
              </h2>
              <span className="text-xs text-ink-500">From the manufacturer</span>
            </div>
            <dl className="grid grid-cols-1 gap-x-8 text-sm md:grid-cols-2">
              {specs.map(([key, value], idx) => (
                <div key={key} className={`flex justify-between gap-3 rounded-lg px-3 py-2.5 ${idx % 2 === 0 ? "bg-ink-50/70" : "bg-white"}`}>
                  <dt className="font-medium text-ink-600">{key}</dt>
                  <dd className="m-0 max-w-[60%] text-right font-semibold text-ink-950">{value}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}

        {/* 7. Pros & cons */}
        {(pros.length > 0 || cons.length > 0) && (
          <Section>
            <div className="mb-5 flex flex-col justify-between gap-2 border-b border-ink-100 pb-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-ink-950">Pros &amp; cons</h2>
                <p className="mt-0.5 text-xs text-ink-500">Independent assessment by {author.name}.</p>
              </div>
              <Link to="/how-we-test" className={`text-xs ${LINK_CLASS}`}>
                Read our testing methodology →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {pros.length > 0 && <BulletBox tone="good" title="Strengths" items={pros} />}
              {cons.length > 0 && <BulletBox tone="warn" title="Trade-offs to keep in mind" items={cons} />}
            </div>
          </Section>
        )}

        {/* 8. Buyer feedback */}
        {feedback && (
          <Section>
            <div className="mb-5 flex flex-col justify-between gap-2 border-b border-ink-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-ink-950">
                  <ChatBubbleLeftRightIcon className="h-5 w-5 text-brand-500" />
                  What long-term buyers say
                </h2>
                <p className="mt-0.5 text-xs text-ink-500">Yearnit’s summary of recurring owner feedback.</p>
              </div>
              <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`inline-flex items-center gap-1 text-xs ${LINK_CLASS}`}>
                <span>Check price on Amazon</span>
                <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
              </AmazonLink>
            </div>

            <p className="mb-5 text-sm leading-relaxed text-ink-700">{feedback.overview}</p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {feedback.praisedFor.length > 0 && <PlainList title="Frequently praised" items={feedback.praisedFor} />}
              {feedback.commonComplaints.length > 0 && <PlainList title="Common complaints" items={feedback.commonComplaints} />}
            </div>
          </Section>
        )}

        {/* 9. Related products */}
        {relatedProducts.length > 0 && (
          <section className="mb-8">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-ink-950">More in {product.category || "this category"}</h2>
                <p className="text-xs text-ink-500">Compare alternatives before you buy.</p>
              </div>
              <Link to="/#featured-catalog" className={`flex-shrink-0 text-xs ${LINK_CLASS}`}>
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky buy bar: always on mobile; on desktop once past the verdict card.
          `invisible` (not just translate) keeps hidden links out of the tab order. */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 pb-safe shadow-[0_-8px_24px_-12px_rgb(11_16_51/0.2)] backdrop-blur-md transition-[transform,visibility] duration-200 ${
          isPastVerdict ? "translate-y-0" : "sm:invisible sm:translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 pt-2.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="truncate text-xs font-bold text-ink-900 sm:text-sm">{product.name}</span>
            {pricing.formattedPrice && (
              <div className="flex flex-shrink-0 flex-wrap items-baseline gap-1.5">
                <span className="text-sm font-black text-ink-950 sm:text-base">{pricing.formattedPrice}</span>
                <span className="text-[10px] text-ink-500 sm:text-[11px]">as of {priceAsOf}</span>
              </div>
            )}
          </div>
          <SaveButton product={product} className="hidden flex-shrink-0 sm:grid" />
          <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`inline-flex flex-shrink-0 items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:px-5 sm:text-sm ${AMAZON_CTA_CLASS}`}>
            <span>Check price</span>
            <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5 flex-shrink-0" />
          </AmazonLink>
        </div>
      </div>
    </>
  );
}

/* ───────────────────────── Small presentational pieces ───────────────────────── */

const Dot = () => (
  <span className="hidden text-ink-300 sm:inline" aria-hidden="true">
    •
  </span>
);

function Section({ children }: { children: ReactNode }) {
  return <section className="mb-8 rounded-3xl border border-ink-100 bg-white p-5 shadow-card sm:p-7">{children}</section>;
}

function AmazonLink({ href, onClick, className, children }: { href: string; onClick: () => void; className: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="sponsored nofollow noopener" onClick={onClick} className={className}>
      {children}
      <span className="sr-only"> (opens Amazon.in in a new tab)</span>
    </a>
  );
}

const TONES = {
  good: { box: "bg-emerald-50/70 border-emerald-200/60", icon: "text-emerald-600", label: "text-emerald-900", panel: "bg-emerald-50/60 border-emerald-200/70", head: "text-emerald-800", bullet: "text-emerald-600", Icon: CheckCircleIcon },
  warn: { box: "bg-amber-50/70 border-amber-200/60", icon: "text-amber-600", label: "text-amber-900", panel: "bg-amber-50/60 border-amber-200/70", head: "text-amber-800", bullet: "text-amber-600", Icon: ExclamationTriangleIcon },
} as const;

function Callout({ tone, label, children }: { tone: keyof typeof TONES; label: string; children: ReactNode }) {
  const t = TONES[tone];
  return (
    <div className={`flex items-start gap-2 rounded-xl border px-3 py-2 ${t.box}`}>
      <t.Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${t.icon}`} />
      <p className="m-0 leading-snug text-ink-800">
        <strong className={t.label}>{label}</strong> {children}
      </p>
    </div>
  );
}

function BulletBox({ tone, title, items }: { tone: keyof typeof TONES; title: string; items: string[] }) {
  const t = TONES[tone];
  return (
    <div className={`rounded-2xl border p-4 sm:p-5 ${t.panel}`}>
      <h3 className={`mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${t.head}`}>
        <t.Icon className={`h-4 w-4 ${t.icon}`} />
        {title}
      </h3>
      <ul className="space-y-2 text-sm text-ink-800">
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
    <div className="rounded-2xl border border-ink-100 bg-ink-50 p-4">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-900">{title}</h3>
      <ul className="list-disc space-y-1.5 pl-4 text-sm text-ink-700">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
