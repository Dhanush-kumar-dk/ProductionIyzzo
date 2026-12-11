import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { InformationCircleIcon, XMarkIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { buildAffiliateUrl } from "../utils/affiliate";
import { getProductPath, DEFAULT_PRICE_AS_OF } from "../data/products";
import type { Product } from "../data/products";
import { calculateProductPricing } from "../utils/pricing";
import { metaEvents, parsePriceValue } from "../utils/tracking";

export type { Product };

interface ProductCardProps {
  product: Product;
  /** Load the first image eagerly (use for the first row of a grid) */
  priority?: boolean;
}

/* ───────────────────────── Constants & helpers ───────────────────────── */

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f3f4f6'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23d1d5db'/%3E%3C/svg%3E";

const STAR_PATH =
  "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

/** Deterministic hash so each card gets its own carousel timing. */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/** 1250 -> "1.3k", 1000 -> "1k", 950 -> "950" */
function formatCount(n: number): string {
  return n > 999 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n);
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ───────────────────────── Hook: pause work when card is off-screen ───────────────────────── */

function useInView<T extends Element>(rootMargin = "100px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    obs.observe(el);
    return () => obs.disconnect();
  }, [rootMargin]);
  return [ref, inView] as const;
}

/* ───────────────────────── Card ───────────────────────── */

function ProductCard({ product, priority = false }: ProductCardProps) {
  const navigate = useNavigate();
  const [cardRef, inView] = useInView<HTMLDivElement>();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false); // hover or keyboard focus
  const [showDisclosure, setShowDisclosure] = useState(false);
  const [brokenImages, setBrokenImages] = useState<ReadonlySet<string>>(() => new Set());

  const productPath = getProductPath(product);
  const affiliateUrl = useMemo(() => buildAffiliateUrl(product.url), [product.url]);
  const pricing = useMemo(() => calculateProductPricing(product.price, product.mrp), [product.price, product.mrp]);

  // Unique, non-empty, not-known-broken images.
  const images = useMemo(() => {
    const raw = [product.image, product.image1, product.image2, ...(product.additionalImages ?? [])];
    const clean = raw.filter((img): img is string => typeof img === "string" && img.trim() !== "" && !brokenImages.has(img));
    return Array.from(new Set(clean));
  }, [product.image, product.image1, product.image2, product.additionalImages, brokenImages]);

  const seed = useMemo(() => hashString(product.id || product.name), [product.id, product.name]);
  const safeIndex = activeIndex < images.length ? activeIndex : 0;

  /* Auto-advance: only while visible, not hovered/focused, tab visible, motion allowed.
     Previously every card on the page ran timers and re-rendered all the time. */
  useEffect(() => {
    if (images.length <= 1 || isPaused || !inView || prefersReducedMotion()) return;

    const initialDelay = 1200 + (seed % 6) * 1100; // 1.2s - 6.7s, staggered per card
    const intervalTime = 4000 + (seed % 4) * 900; // 4.0s - 6.7s
    const next = () => {
      if (document.visibilityState === "visible") setActiveIndex((i) => (i + 1) % images.length);
    };

    let interval: ReturnType<typeof setInterval> | undefined;
    const timeout = setTimeout(() => {
      next();
      interval = setInterval(next, intervalTime);
    }, initialDelay);

    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, [images.length, isPaused, inView, seed]);

  /* A broken image is simply dropped from the list; React re-renders the rest.
     (The old handler also rewrote img.src by hand, fighting React and shifting indexes.) */
  const markBroken = useCallback((url: string) => {
    setBrokenImages((prev) => (prev.has(url) ? prev : new Set(prev).add(url)));
  }, []);

  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    // Ctrl/Cmd + click opens in a new tab, like a normal link.
    if (e.metaKey || e.ctrlKey) {
      window.open(productPath, "_blank", "noopener");
      return;
    }
    navigate(productPath, { state: { product } });
  };

  const handleAmazonClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation(); // don't trigger card navigation
    try {
      metaEvents.initiateCheckout({
        content_ids: [product.id],
        content_name: product.name,
        content_category: product.category || "General",
        content_type: "product",
        num_items: 1,
        value: parsePriceValue(product.price),
        currency: "INR",
      });
    } catch (err) {
      console.warn("Tracking failed:", err); // never block the outbound click
    }
  };

  const rating = typeof product.rating === "number" && product.rating > 0 ? product.rating : null;
  const reviewCount = typeof product.ratingCount === "number" && product.ratingCount > 0 ? product.ratingCount : null;
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;
  const summary = product.shortDetail || product.summary;
  const badge = product.category || product.editorBadge;

  return (
    <>
      <div
        ref={cardRef}
        onClick={handleCardClick}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        className="group relative bg-white rounded-xl sm:rounded-2xl border border-gray-200/90 shadow-2xs hover:shadow-xl hover:border-amber-300 transition-all duration-300 flex flex-col h-full overflow-hidden font-poppins cursor-pointer transform hover:-translate-y-0.5 active:scale-[0.99]"
      >
        {/* Badge + disclosure button */}
        <div className="absolute top-2 inset-x-2 z-20 flex items-center justify-between pointer-events-none gap-1">
          {badge ? (
            <span
              className={`text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full shadow-sm truncate max-w-[75px] xs:max-w-[110px] sm:max-w-none ${product.category
                  ? "bg-gray-950/85 backdrop-blur-sm text-white font-semibold sm:px-2.5 tracking-wide"
                  : "bg-amber-400 text-gray-950 font-bold"
                }`}
            >
              {badge}
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowDisclosure(true);
            }}
            className="pointer-events-auto p-1 sm:p-1.5 rounded-full bg-white/95 hover:bg-white text-gray-500 hover:text-amber-600 shadow-md backdrop-blur-sm transition transform hover:scale-110 active:scale-95 flex-shrink-0"
            title="Affiliate Disclosure"
            aria-label="Affiliate disclosure info"
            aria-haspopup="dialog"
          >
            <InformationCircleIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Image carousel */}
        <div className="relative w-full aspect-square bg-gray-50/70 overflow-hidden flex items-center justify-center">
          {images.length > 0 ? (
            <div
              className="flex h-full w-full transition-transform duration-700 ease-in-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {images.map((url, idx) => (
                <div key={url} className="w-full h-full flex-shrink-0 flex items-center justify-center p-2.5 sm:p-4">
                  <img
                    src={url}
                    alt={idx === 0 ? product.name : `${product.name} - view ${idx + 1}`}
                    aria-hidden={idx !== safeIndex}
                    className="h-full w-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
                    loading={priority && idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                    draggable={false}
                    onError={() => markBroken(url)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <img src={FALLBACK_IMAGE} alt="" className="h-full w-full object-contain p-2.5 sm:p-4" />
          )}

          {images.length > 1 && (
            <div className="absolute bottom-2 inset-x-0 flex justify-center items-center gap-1.5 z-10">
              {images.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  className={`h-1 sm:h-1.5 rounded-full transition-all duration-300 ${safeIndex === idx ? "bg-amber-500 w-3.5 sm:w-4 shadow-sm" : "bg-gray-300/80 hover:bg-gray-400 w-1 sm:w-1.5"
                    }`}
                  aria-label={`Show image ${idx + 1} of ${images.length}`}
                  aria-current={safeIndex === idx}
                />
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-2.5 sm:p-4 flex flex-col flex-1 justify-between bg-white">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug mb-1 min-h-[2rem] sm:min-h-[2.5rem]">
              <Link
                to={productPath}
                state={{ product }}
                onClick={(e: MouseEvent) => e.stopPropagation()}
                className="text-inherit hover:text-blue-600 no-underline"
              >
                {product.name}
              </Link>
            </h3>

            {rating !== null && (
              <div className="flex items-center gap-1 mb-1.5 flex-wrap">
                <div
                  className="flex items-center"
                  role="img"
                  aria-label={`Rated ${rating.toFixed(1)} out of 5${reviewCount ? ` from ${reviewCount} reviews` : ""}`}
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <svg
                      key={i}
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${i < Math.floor(rating)
                          ? "fill-[#FFA41C]"
                          : i < rating
                            ? "fill-[#FFA41C]/60"
                            : "fill-gray-200"
                        }`}
                    >
                      <path d={STAR_PATH} />
                    </svg>
                  ))}
                </div>
                <span aria-hidden="true" className="font-bold text-gray-900 text-[11px] sm:text-xs">
                  {rating.toFixed(1)}
                </span>
                {reviewCount !== null && (
                  <span aria-hidden="true" className="text-[10px] sm:text-[11px] text-gray-400">
                    ({formatCount(reviewCount)})
                  </span>
                )}
              </div>
            )}

            {summary && (
              <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed mb-2.5 hidden xs:block">{summary}</p>
            )}
          </div>

          <div>
            {pricing.formattedPrice && (
              <div className="mb-2">
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-sm sm:text-lg font-black text-gray-950 tracking-tight">{pricing.formattedPrice}</span>
                  {pricing.formattedMrp && (
                    <span className="text-[10px] sm:text-xs text-gray-400 line-through">
                      <span className="sr-only">MRP </span>
                      {pricing.formattedMrp}
                    </span>
                  )}
                  {pricing.discountPercent && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {pricing.discountPercent}% off
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">Price as of {priceAsOf}</p>
              </div>
            )}

            <a
              href={affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={handleAmazonClick}
              className="w-full inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-2.5 sm:px-4 min-h-[38px] sm:min-h-[42px] bg-[#FFD814] hover:bg-[#F7CA00] active:bg-[#F2BC00] text-gray-950 font-bold text-xs sm:text-sm rounded-xl shadow-xs hover:shadow-md transition transform active:scale-95 no-underline border border-[#FCD200]"
              title="Check current price on Amazon.in"
            >
              <span>Check price on Amazon</span>
              <span className="sr-only">(opens in a new tab)</span>
              <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-950 stroke-2 flex-shrink-0" />
            </a>
          </div>
        </div>
      </div>

      {showDisclosure && <DisclosureModal onClose={() => setShowDisclosure(false)} />}
    </>
  );
}

/* ───────────────────────── Disclosure modal ───────────────────────── */

function DisclosureModal({ onClose }: { onClose: () => void }) {
  // Escape to close + lock page scroll while open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Portal to <body>: a `fixed` element inside a transformed card/grid can be
  // clipped or mis-positioned, and stacking contexts can hide it behind other cards.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-poppins"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="affiliate-disclosure-title"
        className="relative w-full max-w-sm bg-white rounded-2xl p-4 sm:p-5 shadow-2xl border border-gray-200 text-gray-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <h2 id="affiliate-disclosure-title" className="flex items-center gap-2 text-amber-600 font-bold text-xs sm:text-sm">
            <InformationCircleIcon className="w-5 h-5 flex-shrink-0" />
            <span>Affiliate Disclosure</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="py-3 text-xs text-gray-600 space-y-2 leading-relaxed">
          <p>
            <strong>Amazon Associates Program:</strong> Yearnit participates in the Amazon Associates Program, an
            affiliate marketing program designed to provide a means for sites to earn commissions by linking to Amazon.in.
          </p>
          <p>
            <strong>Pricing &amp; Live Terms:</strong> Product prices and availability are accurate as of the date/time
            indicated and are subject to change. Any price displayed on Amazon at the time of purchase will apply.
          </p>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="px-4 py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-lg hover:bg-gray-800 transition"
          >
            Understood
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// Product grids re-render often (filters, wishlist); skip cards whose product didn't change.
export default memo(ProductCard);
