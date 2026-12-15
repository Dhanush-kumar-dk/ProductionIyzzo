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
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
  CheckIcon,
  ExclamationTriangleIcon,
  MinusCircleIcon,
  ShareIcon,
  ClockIcon,
  BeakerIcon,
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
    <div className="mx-auto w-full max-w-none animate-pulse px-4 py-6 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading review">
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
  const activeIndex = Math.max(galleryImages.indexOf(activeImage), 0);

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

  const tocItems = [
    (product.summary || highlightBullets.length > 0) && { id: "overview", label: "Overview" },
    { id: "price-history", label: "Price history" },
    specs.length > 0 && { id: "specs", label: "Specifications" },
    (pros.length > 0 || cons.length > 0) && { id: "pros-cons", label: "Pros & cons" },
    feedback && { id: "buyer-feedback", label: "Buyer feedback" },
    relatedProducts.length > 0 && { id: "alternatives", label: "Alternatives" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <>
      <div className="mx-auto w-full max-w-[1320px] px-4 py-4 pb-28 sm:px-6 sm:py-6 lg:px-8">
        {/* 1. Breadcrumbs */}
        <div className="mb-6 flex items-center justify-between gap-2 text-xs text-ink-500">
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
        <header className="mb-7 max-w-5xl">
          {product.category && <p className="mb-3 text-[11px] font-bold uppercase tracking-label text-ink-500">{product.category}</p>}

          <h1 className="break-words text-[26px] font-extrabold leading-[1.15] tracking-tight text-ink-950 sm:text-3xl lg:text-[40px]">{product.name}</h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-ink-500">
            <Link to="/authors" className="group inline-flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-950 text-[11px] font-black text-white">{author.initials}</span>
              <span className="leading-tight">
                <span className="block text-[13px] font-bold text-ink-950 group-hover:underline underline-offset-2">{author.name}</span>
                <span className="block text-[11px] text-ink-500">{author.role}</span>
              </span>
            </Link>

            <span className="hidden h-8 w-px bg-yn-line sm:block" aria-hidden="true" />

            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="h-3.5 w-3.5 text-ink-400" />
              Updated {lastUpdated}
            </span>

            <Link to="/how-we-test" className="inline-flex items-center gap-1.5 font-semibold text-ink-800 hover:text-ink-950 hover:underline underline-offset-2">
              <BeakerIcon className="h-3.5 w-3.5 text-ink-400" />
              How we test
            </Link>

            {rating !== null && ratingCount !== null && (
              <span className="inline-flex items-center gap-1.5">
                <Stars rating={rating} className="h-3.5 w-3.5" label={`Rated ${rating.toFixed(1)} out of 5 from ${ratingCount} Amazon ratings`} />
                <span aria-hidden="true" className="font-bold text-ink-900">{rating.toFixed(1)}</span>
                <span aria-hidden="true">({ratingCount.toLocaleString("en-IN")} Amazon ratings)</span>
              </span>
            )}
          </div>
        </header>

        {/* 3. Gallery + verdict card */}
        <div className="mb-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="group relative overflow-hidden rounded-3xl bg-yn-sunken">
              <div className="flex aspect-square items-center justify-center p-8 sm:aspect-[5/4] sm:p-14">
                {/* Main image is the page's LCP element: load it eagerly with high priority */}
                <img
                  src={activeImage}
                  alt={product.name}
                  loading="eager"
                  {...{ fetchpriority: "high" } /* React 18 only passes the lowercase attribute through */}
                  decoding="async"
                  className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              </div>

              {product.editorBadge && (
                <div className="absolute left-4 top-4 z-10 rounded-full bg-ink-950 px-3 py-1.5 text-[10px] font-bold uppercase tracking-label text-white">{product.editorBadge}</div>
              )}

              <button
                onClick={handleShare}
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white text-ink-700 shadow-xs ring-1 ring-ink-900/5 transition hover:text-ink-950 hover:shadow-sm"
                title="Share review"
                aria-label="Share review"
              >
                <ShareIcon className="h-4 w-4" />
              </button>
              <div role="status" aria-live="polite">
                {isCopied && <div className="absolute right-4 top-14 rounded-md bg-ink-950 px-2 py-1 text-[11px] font-semibold text-white shadow-md">Link copied</div>}
              </div>

              {galleryImages.length > 1 && (
                <div className="absolute bottom-4 right-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-ink-700 ring-1 ring-ink-900/5" aria-hidden="true">
                  {activeIndex + 1} / {galleryImages.length}
                </div>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img}
                    onClick={() => setSelectedImage(img)}
                    onMouseEnter={() => setSelectedImage(img)}
                    aria-label={`Show image ${idx + 1} of ${galleryImages.length}`}
                    aria-pressed={activeImage === img}
                    className={`flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-yn-sunken p-1.5 transition sm:h-20 sm:w-20 ${
                      activeImage === img ? "ring-2 ring-ink-950 ring-offset-2 ring-offset-yn-page" : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain mix-blend-multiply" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside ref={verdictCardRef} className="lg:sticky lg:top-28 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-yn-line bg-white shadow-card">
              <div className="flex items-start gap-4 p-5 sm:p-6">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-label text-ink-500">Yearnit verdict</p>
                  {verdictLineText && <h2 className="mt-1.5 text-lg font-extrabold leading-snug tracking-tight text-ink-950 sm:text-xl">{verdictLineText}</h2>}
                </div>
                {yearnitScore !== null && <ScoreRing score={yearnitScore} />}
              </div>

              {(bestForText || skipIfText) && (
                <dl className="mx-5 divide-y divide-yn-line border-y border-yn-line sm:mx-6">
                  {bestForText && <FitRow tone="good" label="Best for" text={bestForText} />}
                  {skipIfText && <FitRow tone="warn" label="Skip if" text={skipIfText} />}
                </dl>
              )}

              {pricing.formattedPrice && (
                <div className="px-5 pt-5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-[34px] font-black leading-none tracking-tight tabular-nums text-ink-950">{pricing.formattedPrice}</span>
                    {pricing.discountPercent && <span className="rounded-full bg-yn-sale/10 px-2.5 py-1 text-xs font-extrabold text-yn-sale">{pricing.discountPercent}% off</span>}
                  </div>
                  {(pricing.formattedMrp || pricing.formattedSavings) && (
                    <p className="mt-2 text-xs text-ink-500">
                      {pricing.formattedMrp && (
                        <>
                          MRP <span className="line-through">{pricing.formattedMrp}</span>
                        </>
                      )}
                      {pricing.formattedMrp && pricing.formattedSavings && <span aria-hidden="true"> · </span>}
                      {pricing.formattedSavings && <span className="font-semibold text-yn-success">You save {pricing.formattedSavings}</span>}
                    </p>
                  )}
                  <p className="mt-1.5 text-[11px] text-ink-400">Price as of {priceAsOf} on Amazon.in. Prices may change.</p>
                </div>
              )}

              <div className="space-y-2.5 p-5 sm:p-6">
                <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`inline-flex w-full items-center justify-center gap-2 px-4 py-4 text-[15px] transition hover:shadow-sm ${AMAZON_CTA_CLASS}`}>
                  <span>Buy now on Amazon</span>
                  <ArrowTopRightOnSquareIcon className="h-4 w-4" aria-hidden="true" />
                </AmazonLink>

                <div className="grid grid-cols-2 gap-2.5">
                  <SaveButton product={product} variant="pill" />
                  {pricing.currentPrice !== null && (
                    <button
                      type="button"
                      onClick={handleOpenAlert}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-xs font-bold text-ink-800 transition hover:border-ink-300 hover:bg-ink-50 sm:text-sm"
                    >
                      <BellAlertIcon className="h-4 w-4" />
                      Price alert
                    </button>
                  )}
                </div>

                <p className="pt-1 text-center text-[11px] text-ink-500">Same price as Amazon.in · no extra cost to you</p>
              </div>

              <div className="border-t border-yn-line bg-yn-sunken/60 px-5 py-3 text-center sm:px-6">
                <Link to="/affiliate-disclosure" className="text-[11px] text-ink-500 hover:text-ink-900 hover:underline">
                  As an Amazon Associate, Yearnit earns from qualifying purchases.
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* On-this-page jump links */}
        {tocItems.length > 2 && (
          <nav aria-label="On this page" className="-mx-4 mb-6 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
            <ul className="flex gap-2 whitespace-nowrap">
              {tocItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className="inline-flex rounded-full border border-yn-line bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-ink-300 hover:text-ink-950"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* 4. Editorial summary */}
        {(product.summary || highlightBullets.length > 0) && (
          <Section id="overview" eyebrow="Overview" title="Editorial summary & key highlights">
            {product.summary && <p className="max-w-4xl text-[15px] leading-7 text-ink-700">{product.summary}</p>}
            {highlightBullets.length > 0 && (
              <ul className={`grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-2 ${product.summary ? "mt-6 border-t border-yn-line pt-6" : ""}`}>
                {highlightBullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-ink-800">
                    <span className="mt-0.5 grid h-5 w-5 flex-shrink-0 place-items-center rounded-full bg-ink-950 text-white" aria-hidden="true">
                      <CheckIcon className="h-3 w-3" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        {/* 5. Price history */}
        <PriceHistoryTracker product={product} openAlertTrigger={alertTrigger} />

        {/* 6. Specifications */}
        {specs.length > 0 && (
          <Section id="specs" eyebrow="Specifications" title="Technical details" subtitle="From the manufacturer">
            <dl className="grid grid-cols-1 gap-x-12 text-sm md:grid-cols-2">
              {specs.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 border-b border-yn-line py-3">
                  <dt className="text-ink-500">{key}</dt>
                  <dd className="m-0 max-w-[60%] text-right font-semibold text-ink-950">{value}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}

        {/* 7. Pros & cons */}
        {(pros.length > 0 || cons.length > 0) && (
          <Section
            id="pros-cons"
            eyebrow="Our assessment"
            title="Pros & cons"
            subtitle={`Independent assessment by ${author.name}.`}
            action={
              <Link to="/how-we-test" className={`text-xs ${LINK_CLASS}`}>
                Read our testing methodology →
              </Link>
            }
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pros.length > 0 && <BulletBox tone="good" title="Strengths" items={pros} />}
              {cons.length > 0 && <BulletBox tone="warn" title="Trade-offs to keep in mind" items={cons} />}
            </div>
          </Section>
        )}

        {/* 8. Buyer feedback */}
        {feedback && (
          <Section
            id="buyer-feedback"
            eyebrow="Owner feedback"
            title="What long-term buyers say"
            subtitle="Yearnit’s summary of recurring owner feedback."
            action={
              <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`inline-flex items-center gap-1 text-xs ${LINK_CLASS}`}>
                <span>Buy now</span>
                <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </AmazonLink>
            }
          >
            <p className="mb-6 max-w-4xl text-[15px] leading-7 text-ink-700">{feedback.overview}</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {feedback.praisedFor.length > 0 && <BulletBox tone="good" title="Frequently praised" items={feedback.praisedFor} />}
              {feedback.commonComplaints.length > 0 && <BulletBox tone="warn" title="Common complaints" items={feedback.commonComplaints} />}
            </div>
          </Section>
        )}

        {/* 9. Related products */}
        {relatedProducts.length > 0 && (
          <section id="alternatives" className="mb-8 mt-12 scroll-mt-28">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="mb-1 text-[11px] font-bold uppercase tracking-label text-ink-500">Alternatives</p>
                <h2 className="text-xl font-extrabold tracking-tight text-ink-950 sm:text-2xl">More in {product.category || "this category"}</h2>
                <p className="mt-1 text-sm text-ink-500">Compare alternatives before you buy.</p>
              </div>
              <Link to="/#featured-catalog" className={`flex-shrink-0 text-xs ${LINK_CLASS}`}>
                View all →
              </Link>
            </div>
            <div className="product-grid">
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
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-yn-line bg-white/95 pb-safe shadow-[0_-8px_24px_-12px_rgb(11_16_51/0.2)] backdrop-blur-md transition-[transform,visibility] duration-200 ${
          isPastVerdict ? "translate-y-0" : "sm:invisible sm:translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="hidden h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-yn-sunken p-1 sm:flex">
              <img src={product.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain mix-blend-multiply" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-xs font-bold text-ink-900 sm:text-sm">{product.name}</span>
              {pricing.formattedPrice && (
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-sm font-black tabular-nums text-ink-950 sm:text-base">{pricing.formattedPrice}</span>
                  {pricing.discountPercent && <span className="text-[11px] font-bold text-yn-sale">{pricing.discountPercent}% off</span>}
                  <span className="hidden text-[11px] text-ink-500 sm:inline">as of {priceAsOf}</span>
                </div>
              )}
            </div>
          </div>
          {yearnitScore !== null && (
            <span className="hidden flex-shrink-0 rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs font-black tabular-nums text-white md:inline-block" aria-label={`Yearnit score ${yearnitScore.toFixed(1)} out of 10`}>
              {yearnitScore.toFixed(1)}
              <span className="font-bold text-ink-300">/10</span>
            </span>
          )}
          <SaveButton product={product} className="hidden flex-shrink-0 sm:grid" />
          <AmazonLink href={affiliateUrl} onClick={handleCheckPrice} className={`inline-flex flex-shrink-0 items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:px-6 sm:text-sm ${AMAZON_CTA_CLASS}`}>
            <span>Buy now</span>
          </AmazonLink>
        </div>
      </div>
    </>
  );
}

/* ───────────────────────── Small presentational pieces ───────────────────────── */

function Section({
  id,
  eyebrow,
  title,
  subtitle,
  action,
  children,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mb-6 scroll-mt-28 rounded-3xl border border-yn-line bg-white p-5 sm:p-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {eyebrow && <p className="mb-1 text-[11px] font-bold uppercase tracking-label text-ink-500">{eyebrow}</p>}
          <h2 className="text-xl font-extrabold tracking-tight text-ink-950 sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
        </div>
        {action && <div className="flex-shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

function AmazonLink({ href, onClick, className, children }: { href: string; onClick: () => void; className: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="sponsored nofollow noopener" onClick={onClick} className={className}>
      {children}
      <span className="sr-only"> (opens Amazon.in in a new tab)</span>
    </a>
  );
}

/** Circular Yearnit score: the ring fills to score / 10. */
function ScoreRing({ score }: { score: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score / 10, 0), 1);
  return (
    <div className="relative grid h-[72px] w-[72px] flex-shrink-0 place-items-center" role="img" aria-label={`Yearnit score ${score.toFixed(1)} out of 10`}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#EFEEEC" strokeWidth="5" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="#111111" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <div aria-hidden="true" className="text-center leading-none">
        <div className="text-xl font-black tabular-nums text-ink-950">{score.toFixed(1)}</div>
        <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-ink-400">/ 10</div>
      </div>
    </div>
  );
}

const TONES = {
  good: { icon: "text-yn-success", head: "text-ink-950", Icon: CheckCircleIcon, Item: CheckCircleIcon },
  warn: { icon: "text-ink-500", head: "text-ink-950", Icon: ExclamationTriangleIcon, Item: MinusCircleIcon },
} as const;

function FitRow({ tone, label, text }: { tone: keyof typeof TONES; label: string; text: string }) {
  const t = TONES[tone];
  return (
    <div className="flex items-start gap-3 py-3 text-[13px]">
      <t.Icon className={`mt-0.5 h-4 w-4 flex-shrink-0 ${t.icon}`} aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-[11px] font-bold uppercase tracking-label text-ink-500">{label}</dt>
        <dd className="m-0 mt-0.5 leading-snug text-ink-800">{text}</dd>
      </div>
    </div>
  );
}

function BulletBox({ tone, title, items }: { tone: keyof typeof TONES; title: string; items: string[] }) {
  const t = TONES[tone];
  return (
    <div className="rounded-2xl bg-yn-sunken/70 p-5 sm:p-6">
      <h3 className={`mb-4 flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-label ${t.head}`}>
        {title}
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold tabular-nums text-ink-500 ring-1 ring-yn-line">{items.length}</span>
      </h3>
      <ul className="space-y-3 text-sm leading-relaxed text-ink-800">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <t.Item className={`mt-0.5 h-4 w-4 flex-shrink-0 ${t.icon}`} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
