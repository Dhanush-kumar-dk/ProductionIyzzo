import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InformationCircleIcon, XMarkIcon, ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { buildAffiliateUrl } from "../utils/affiliate";
import { getProductPath, DEFAULT_PRICE_AS_OF } from "../data/products";
import type { Product } from "../data/products";
import { calculateProductPricing } from "../utils/pricing";
import { metaEvents, parsePriceValue } from "../utils/tracking";
import SaveButton from "./SaveButton";
import Modal from "./ui/Modal";
import Stars from "./ui/Stars";

export type { Product };

interface ProductCardProps {
  product: Product;
  /** Load the first image eagerly (use for the first row of a grid) */
  priority?: boolean;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='%23f3f4f6'%3E%3Crect width='400' height='400'/%3E%3Cpath d='M160 160h80v80h-80z' fill='%23d1d5db'/%3E%3C/svg%3E";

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

/** Pause work (image rotation) while the card is off-screen. */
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
  const [cardRef, inView] = useInView<HTMLElement>();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showDisclosure, setShowDisclosure] = useState(false);
  const [brokenImages, setBrokenImages] = useState<ReadonlySet<string>>(() => new Set());

  const productPath = getProductPath(product);
  const affiliateUrl = useMemo(() => buildAffiliateUrl(product.url), [product.url]);
  const pricing = useMemo(() => calculateProductPricing(product.price, product.mrp), [product.price, product.mrp]);

  const images = useMemo(() => {
    const raw = [product.image, product.image1, product.image2, ...(product.additionalImages ?? [])];
    const clean = raw.filter((img): img is string => typeof img === "string" && img.trim() !== "" && !brokenImages.has(img));
    return Array.from(new Set(clean));
  }, [product.image, product.image1, product.image2, product.additionalImages, brokenImages]);

  const seed = useMemo(() => hashString(product.id || product.name), [product.id, product.name]);
  const safeIndex = activeIndex < images.length ? activeIndex : 0;

  /* Auto-advance only while visible, not hovered/focused, tab visible and motion allowed. */
  useEffect(() => {
    if (images.length <= 1 || isPaused || !inView || prefersReducedMotion()) return;
    const initialDelay = 1200 + (seed % 6) * 1100;
    const intervalTime = 4000 + (seed % 4) * 900;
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

  const markBroken = useCallback((url: string) => {
    setBrokenImages((prev) => (prev.has(url) ? prev : new Set(prev).add(url)));
  }, []);

  const handleAmazonClick = () => {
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
  const score = typeof product.yearnitScore === "number" && product.yearnitScore > 0 ? product.yearnitScore : null;
  const priceAsOf = product.priceTimestamp || DEFAULT_PRICE_AS_OF;
  const blurb = product.verdictLine || product.shortDetail || product.summary;

  return (
    <>
      <article
        ref={cardRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card-hover motion-reduce:transform-none"
      >
        {/* Image */}
        <div className="relative aspect-square w-full overflow-hidden bg-gradient-to-b from-ink-50 to-white">
          {images.length > 0 ? (
            <div
              className="flex h-full w-full transition-transform duration-700 ease-in-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${safeIndex * 100}%)` }}
            >
              {images.map((url, idx) => (
                <div key={url} className="flex h-full w-full flex-shrink-0 items-center justify-center p-4 sm:p-6">
                  <img
                    src={url}
                    alt={idx === 0 ? product.name : ""}
                    aria-hidden={idx !== safeIndex}
                    className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                    loading={priority && idx === 0 ? "eager" : "lazy"}
                    fetchPriority={priority && idx === 0 ? "high" : "auto"}
                    decoding="async"
                    draggable={false}
                    onError={() => markBroken(url)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <img src={FALLBACK_IMAGE} alt="" className="h-full w-full object-contain p-4" />
          )}

          {/* Top row: score + save */}
          <div className="absolute inset-x-2.5 top-2.5 z-20 flex items-start justify-between gap-2">
            {score !== null ? (
              <span
                className="inline-flex items-baseline gap-0.5 rounded-lg bg-ink-950/90 px-2 py-1 text-white shadow-xs backdrop-blur"
                title="Yearnit editorial score"
              >
                <span className="text-xs sm:text-sm font-black leading-none text-amber-300">{score.toFixed(1)}</span>
                <span className="text-[9px] font-semibold text-ink-300">/10</span>
                <span className="sr-only"> Yearnit score</span>
              </span>
            ) : (
              <span />
            )}
            <SaveButton product={product} />
          </div>

          {pricing.discountPercent && (
            <span className="absolute bottom-2.5 left-2.5 z-10 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              −{pricing.discountPercent}%
            </span>
          )}

          {images.length > 1 && (
            <div className="absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-center gap-1.5">
              {images.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    safeIndex === idx ? "w-4 bg-brand-500" : "w-1.5 bg-ink-300/80 hover:bg-ink-400"
                  }`}
                  aria-label={`Show image ${idx + 1} of ${images.length}`}
                  aria-current={safeIndex === idx}
                />
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col p-3 sm:p-4">
          {product.category && (
            <p className="mb-1 truncate text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-brand-600">
              {product.category}
            </p>
          )}

          <h3 className="mb-1.5 min-h-[2.5rem] text-[13px] sm:text-sm font-bold leading-snug text-ink-900">
            {/* Stretched link: the whole card is clickable, keyboard-reachable, and supports ctrl/cmd-click natively */}
            <Link
              to={productPath}
              state={{ product }}
              className="line-clamp-2 after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:outline-none group-hover:text-brand-700"
            >
              {product.name}
            </Link>
          </h3>

          {rating !== null && (
            <div className="mb-2 flex items-center gap-1">
              <Stars rating={rating} label={`Rated ${rating.toFixed(1)} out of 5 on Amazon${reviewCount ? ` from ${reviewCount} ratings` : ""}`} />
              <span aria-hidden="true" className="text-[11px] font-bold text-ink-800">{rating.toFixed(1)}</span>
              {reviewCount !== null && (
                <span aria-hidden="true" className="text-[10px] sm:text-[11px] text-ink-400">({formatCount(reviewCount)})</span>
              )}
            </div>
          )}

          {blurb && (
            <div className="mb-3 hidden xs:block">
              <p className="line-clamp-2 text-[11px] sm:text-xs leading-relaxed text-ink-500">{blurb}</p>
            </div>
          )}

          <div className="mt-auto">
            {pricing.formattedPrice && (
              <div className="mb-2.5">
                <div className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="text-base sm:text-lg font-black tracking-tight text-ink-950">{pricing.formattedPrice}</span>
                  {pricing.formattedMrp && (
                    <span className="text-[11px] sm:text-xs text-ink-400 line-through">
                      <span className="sr-only">MRP </span>
                      {pricing.formattedMrp}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[10px] leading-tight text-ink-400">as of {priceAsOf}</p>
              </div>
            )}

            <a
              href={affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener"
              onClick={handleAmazonClick}
              className="relative z-20 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-amazon-border bg-amazon px-2.5 py-2 text-xs sm:text-[13px] font-bold text-ink-950 shadow-xs transition hover:bg-amazon-hover active:scale-[0.98] active:bg-amazon-active"
            >
              <span className="whitespace-nowrap">
                Check price<span className="hidden sm:inline"> on Amazon</span>
              </span>
              <span className="sr-only">on Amazon (opens in a new tab)</span>
              <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5 flex-shrink-0 stroke-2" />
            </a>

            <button
              type="button"
              onClick={() => setShowDisclosure(true)}
              aria-haspopup="dialog"
              className="relative z-20 mx-auto mt-1.5 flex items-center gap-1 text-[10px] text-ink-400 transition hover:text-ink-700"
            >
              <InformationCircleIcon className="h-3 w-3" />
              Affiliate link
            </button>
          </div>
        </div>
      </article>

      {showDisclosure && <DisclosureModal onClose={() => setShowDisclosure(false)} />}
    </>
  );
}

/* ───────────────────────── Disclosure modal ───────────────────────── */

function DisclosureModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose} labelledBy="affiliate-disclosure-title" className="w-full max-w-sm">
      <div className="rounded-2xl border border-ink-100 bg-white p-5 text-ink-800 shadow-2xl">
        <div className="flex items-center justify-between border-b border-ink-100 pb-3">
          <h2 id="affiliate-disclosure-title" className="flex items-center gap-2 text-sm font-bold text-brand-700">
            <InformationCircleIcon className="h-5 w-5 flex-shrink-0" />
            Affiliate disclosure
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1 text-ink-400 transition hover:bg-ink-50 hover:text-ink-700">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-2 py-3 text-xs leading-relaxed text-ink-600">
          <p>
            <strong className="text-ink-900">Amazon Associates:</strong> Yearnit takes part in the Amazon Associates Program and may earn a
            commission when you buy through our links, at no extra cost to you. It never affects our scores or rankings.
          </p>
          <p>
            <strong className="text-ink-900">Prices:</strong> prices and availability are accurate as of the time shown and may change.
            The price on Amazon at the time of purchase applies.
          </p>
        </div>
        <div className="flex justify-end pt-1">
          <button type="button" onClick={onClose} autoFocus className="rounded-lg bg-ink-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-ink-800">
            Got it
          </button>
        </div>
      </div>
    </Modal>
  );
}

// Grids re-render often (filters, wishlist); skip cards whose product didn't change.
export default memo(ProductCard);
