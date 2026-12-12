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
import SaveButton from "./SaveButton";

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
  const verdict = product.verdictLine || product.shortDetail || product.summary;

  return (
    <>
      <div
        ref={cardRef}
        onClick={handleCardClick}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-yn-line bg-white font-poppins shadow-xs transition duration-300 hover:-translate-y-0.5 hover:shadow-yn-lg active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none sm:rounded-2xl"
      >
        {/* Image well: score badge, save heart, carousel */}
        <div className="relative bg-yn-sunken p-2 sm:p-3">
          <div className="absolute left-3.5 top-3.5 z-20 sm:left-5 sm:top-5">
            {typeof product.yearnitScore === "number" ? (
              <span
                className="rounded-md bg-yn-ink px-1.5 py-0.5 text-[13px] font-extrabold text-white sm:rounded-lg sm:px-2 sm:text-sm"
                title="Yearnit score out of 10"
              >
                {product.yearnitScore.toFixed(1)}
                <span className="sr-only"> out of 10 Yearnit score</span>
              </span>
            ) : (
              product.editorBadge && (
                <span className="block max-w-[110px] truncate rounded-full bg-yn-ink px-2 py-0.5 text-xs font-semibold text-white sm:max-w-none">
                  {product.editorBadge}
                </span>
              )
            )}
          </div>
          <SaveButton product={product} className="absolute right-2 top-2 z-20 !h-11 !w-11 sm:right-3 sm:top-3" />

          <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg sm:rounded-xl md:aspect-[4/3]">
            {images.length > 0 ? (
              <div
                className="flex h-full w-full transition-transform duration-700 ease-in-out motion-reduce:transition-none"
                style={{ transform: `translateX(-${safeIndex * 100}%)` }}
              >
                {images.map((url, idx) => (
                  <div key={url} className="flex h-full w-full flex-shrink-0 items-center justify-center p-2 sm:p-3">
                    <img
                      src={url}
                      alt={idx === 0 ? product.name : `${product.name} - view ${idx + 1}`}
                      aria-hidden={idx !== safeIndex}
                      className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                      loading={priority && idx === 0 ? "eager" : "lazy"}
                      decoding="async"
                      draggable={false}
                      onError={() => markBroken(url)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <img src={FALLBACK_IMAGE} alt="" className="h-full w-full object-contain p-3" />
            )}
          </div>

          {images.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1.5 sm:bottom-4">
              {images.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    safeIndex === idx ? "w-4 bg-yn-action" : "w-1.5 bg-yn-control/60 hover:bg-yn-control"
                  }`}
                  aria-label={`Show image ${idx + 1} of ${images.length}`}
                  aria-current={safeIndex === idx}
                />
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col gap-1.5 p-2.5 sm:p-4">
          {product.category && (
            <p className="hidden truncate text-xs font-bold uppercase tracking-[0.06em] text-yn-muted xs:block">{product.category}</p>
          )}

          <h3 className="line-clamp-3 text-sm font-semibold leading-5 text-yn-ink sm:line-clamp-2 sm:text-[15px] sm:leading-[22px]">
            <Link
              to={productPath}
              state={{ product }}
              onClick={(e: MouseEvent) => e.stopPropagation()}
              className="text-inherit no-underline hover:text-yn-link"
            >
              {product.name}
            </Link>
          </h3>

          {rating !== null && (
            <div className="flex flex-wrap items-center gap-1">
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
                    className={`h-3.5 w-3.5 ${
                      i < Math.floor(rating) ? "fill-yn-star" : i < rating ? "fill-yn-star/60" : "fill-yn-line"
                    }`}
                  >
                    <path d={STAR_PATH} />
                  </svg>
                ))}
              </div>
              <span aria-hidden="true" className="text-xs font-bold text-yn-ink">
                {rating.toFixed(1)}
              </span>
              {reviewCount !== null && (
                <span aria-hidden="true" className="text-xs text-yn-subtle">
                  ({formatCount(reviewCount)})
                </span>
              )}
            </div>
          )}

          {verdict && (
            <div className="hidden xs:block">
              <p className="line-clamp-2 text-[13px] leading-5 text-yn-muted">{verdict}</p>
            </div>
          )}

          <div className="mt-auto pt-1.5">
            {pricing.formattedPrice && (
              <>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[17px] font-extrabold tracking-[-0.01em] text-yn-ink sm:text-lg">{pricing.formattedPrice}</span>
                  {pricing.formattedMrp && (
                    <s className="text-xs text-yn-subtle">
                      <span className="sr-only">MRP </span>
                      {pricing.formattedMrp}
                    </s>
                  )}
                  {pricing.discountPercent && (
                    <span className="rounded-md bg-yn-success-bg px-1.5 text-xs font-bold leading-5 text-yn-success">
                      ↓ {pricing.discountPercent}%<span className="sr-only"> off MRP</span>
                    </span>
                  )}
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-xs leading-[18px] text-yn-subtle">
                  <span className="min-w-0 truncate">Price as of {priceAsOf}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowDisclosure(true);
                    }}
                    className="-m-1.5 flex-shrink-0 rounded-full p-1.5 text-yn-subtle transition hover:text-yn-ink"
                    title="Affiliate disclosure"
                    aria-label="Affiliate disclosure info"
                    aria-haspopup="dialog"
                  >
                    <InformationCircleIcon className="h-4 w-4" />
                  </button>
                </p>
              </>
            )}

            <a
              href={affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={handleAmazonClick}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-amazon-border bg-amazon px-2 text-center text-[13px] font-semibold leading-tight text-yn-ink no-underline transition hover:bg-amazon-hover active:bg-amazon-active sm:px-4 sm:text-sm"
              title="Check current price on Amazon.in"
            >
              <span>
                <span className="lg:hidden">View on Amazon</span>
                <span className="hidden lg:inline">Check price on Amazon</span>
              </span>
              <span className="sr-only">(opens in a new tab)</span>
              <ArrowTopRightOnSquareIcon className="hidden h-4 w-4 flex-shrink-0 stroke-2 xs:block" aria-hidden="true" />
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
